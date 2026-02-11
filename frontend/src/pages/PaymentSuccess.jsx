import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth, API } from "@/App";
import axios from "axios";
import { Check, X, Loader2, ArrowRight } from "lucide-react";

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState("checking"); // checking, success, failed
  const [attempts, setAttempts] = useState(0);
  const token = localStorage.getItem("token");

  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    if (!sessionId) {
      setStatus("failed");
      return;
    }

    const checkStatus = async () => {
      try {
        const response = await axios.get(`${API}/payments/status/${sessionId}`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        });

        if (response.data.payment_status === "paid") {
          setStatus("success");
          await refreshUser();
        } else if (response.data.status === "expired") {
          setStatus("failed");
        } else if (attempts < 5) {
          // Continue polling
          setTimeout(() => setAttempts(a => a + 1), 2000);
        } else {
          setStatus("failed");
        }
      } catch (error) {
        if (attempts < 5) {
          setTimeout(() => setAttempts(a => a + 1), 2000);
        } else {
          setStatus("failed");
        }
      }
    };

    checkStatus();
  }, [sessionId, attempts]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="glass-heavy rounded-lg p-8 max-w-md w-full text-center">
        {status === "checking" && (
          <>
            <Loader2 className="w-16 h-16 text-red-600 mx-auto mb-4 animate-spin" />
            <h1 className="text-2xl font-black mb-2">PROCESSING PAYMENT</h1>
            <p className="text-zinc-400">Please wait while we confirm your payment...</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-20 h-20 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-4">
              <Check className="w-10 h-10 text-green-500" />
            </div>
            <h1 className="text-2xl font-black mb-2 text-green-500">PAYMENT SUCCESSFUL!</h1>
            <p className="text-zinc-400 mb-6">Your purchase has been processed successfully.</p>
            <Link to="/dashboard">
              <Button className="btn-primary px-8">
                Continue to Dashboard <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </>
        )}

        {status === "failed" && (
          <>
            <div className="w-20 h-20 rounded-full bg-red-600/20 flex items-center justify-center mx-auto mb-4">
              <X className="w-10 h-10 text-red-500" />
            </div>
            <h1 className="text-2xl font-black mb-2 text-red-500">PAYMENT FAILED</h1>
            <p className="text-zinc-400 mb-6">Something went wrong with your payment. Please try again.</p>
            <div className="flex gap-3 justify-center">
              <Link to="/store">
                <Button className="btn-secondary">
                  Try Again
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="ghost">
                  Go to Dashboard
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
