import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, API } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { 
  Flame, ArrowLeft, Rocket, Shield, Eye, Crown, 
  Zap, ShoppingCart, Check, Star, Sparkles, Gift
} from "lucide-react";

const PACKAGES = {
  boost_10: { name: "10 Boost Credits", price: 4.99, credits: 10 },
  boost_50: { name: "50 Boost Credits", price: 19.99, credits: 50, popular: true },
  boost_100: { name: "100 Boost Credits", price: 34.99, credits: 100 },
  elite_monthly: { name: "Elite Monthly", price: 14.99, tier: "elite" },
  powerup_shield: { name: "Shield Pack (3x)", price: 4.99, item: "shield" },
  powerup_spotlight: { name: "Spotlight Pack (3x)", price: 7.99, item: "spotlight" },
  powerup_surge: { name: "Visibility Surge Pack (3x)", price: 4.99, item: "visibility_surge" }
};

const Store = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(null);
  const [inventory, setInventory] = useState({ shield: 0, spotlight: 0, visibility_surge: 0 });
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const response = await axios.get(`${API}/user/inventory`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        });
        setInventory(response.data);
      } catch (error) {
        console.error("Inventory error:", error);
      }
    };
    fetchInventory();
  }, []);

  const handlePurchase = async (packageId) => {
    setLoading(packageId);
    try {
      const response = await axios.post(
        `${API}/payments/checkout`,
        {
          package_type: PACKAGES[packageId].tier ? "subscription" : 
                        PACKAGES[packageId].credits ? "boost_credits" : "powerup",
          package_id: packageId,
          origin_url: window.location.origin
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        }
      );
      
      // Redirect to Stripe
      window.location.href = response.data.checkout_url;
    } catch (error) {
      toast.error(error.response?.data?.detail || "Checkout failed");
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-heavy border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-yellow-500" />
            <span className="font-bold">STORE</span>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1 bg-zinc-800 rounded-full">
            <Rocket className="w-4 h-4 text-red-500" />
            <span className="text-sm">{user?.boost_credits || 0}</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Inventory Summary */}
        <div className="glass-heavy rounded-lg p-4 mb-8">
          <h3 className="text-sm text-zinc-500 mb-3 uppercase tracking-wider">Your Inventory</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-zinc-900/50 rounded-lg">
              <Shield className="w-6 h-6 text-blue-500 mx-auto mb-1" />
              <p className="text-xl font-bold">{inventory.shield}</p>
              <p className="text-xs text-zinc-500">Shields</p>
            </div>
            <div className="text-center p-3 bg-zinc-900/50 rounded-lg">
              <Eye className="w-6 h-6 text-yellow-500 mx-auto mb-1" />
              <p className="text-xl font-bold">{inventory.spotlight}</p>
              <p className="text-xs text-zinc-500">Spotlights</p>
            </div>
            <div className="text-center p-3 bg-zinc-900/50 rounded-lg">
              <Zap className="w-6 h-6 text-orange-500 mx-auto mb-1" />
              <p className="text-xl font-bold">{inventory.visibility_surge}</p>
              <p className="text-xs text-zinc-500">Surges</p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="boosts" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-zinc-900">
            <TabsTrigger value="boosts" data-testid="boosts-tab" className="data-[state=active]:bg-red-600">
              <Rocket className="w-4 h-4 mr-2" /> Boosts
            </TabsTrigger>
            <TabsTrigger value="powerups" data-testid="powerups-tab" className="data-[state=active]:bg-red-600">
              <Zap className="w-4 h-4 mr-2" /> Power-Ups
            </TabsTrigger>
            <TabsTrigger value="elite" data-testid="elite-tab" className="data-[state=active]:bg-red-600">
              <Crown className="w-4 h-4 mr-2" /> Elite
            </TabsTrigger>
          </TabsList>

          {/* Boost Credits */}
          <TabsContent value="boosts" className="space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-black mb-2">BOOST <span className="text-red-600">CREDITS</span></h2>
              <p className="text-zinc-400">Push your posts to the trending feed</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-4">
              {["boost_10", "boost_50", "boost_100"].map((id) => {
                const pkg = PACKAGES[id];
                return (
                  <div 
                    key={id} 
                    className={`glass-heavy rounded-lg p-6 relative ${
                      pkg.popular ? "border-2 border-red-600 glow-red" : ""
                    }`}
                  >
                    {pkg.popular && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-red-600 text-xs font-bold rounded-full">
                        POPULAR
                      </span>
                    )}
                    <div className="text-center mb-4">
                      <Rocket className="w-12 h-12 text-red-500 mx-auto mb-2" />
                      <h3 className="text-xl font-bold">{pkg.credits} Credits</h3>
                    </div>
                    <p className="text-3xl font-black text-center mb-4">${pkg.price}</p>
                    <Button
                      onClick={() => handlePurchase(id)}
                      disabled={loading === id}
                      data-testid={`buy-${id}-btn`}
                      className="w-full btn-primary"
                    >
                      {loading === id ? "Processing..." : "Buy Now"}
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Boost Tiers Explanation */}
            <div className="glass-heavy rounded-lg p-6 mt-6">
              <h3 className="font-bold mb-4">Boost Tiers</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 bg-zinc-900/50 rounded-lg">
                  <p className="font-bold text-lg">1x Boost</p>
                  <p className="text-sm text-zinc-400">2 hours • 10 credits</p>
                  <p className="text-xs text-zinc-500 mt-2">1.5x visibility multiplier</p>
                </div>
                <div className="p-4 bg-zinc-900/50 rounded-lg border border-red-600/30">
                  <p className="font-bold text-lg">3x Boost</p>
                  <p className="text-sm text-zinc-400">6 hours • 25 credits</p>
                  <p className="text-xs text-zinc-500 mt-2">2x visibility multiplier</p>
                </div>
                <div className="p-4 bg-zinc-900/50 rounded-lg border border-yellow-600/30">
                  <p className="font-bold text-lg">5x Boost</p>
                  <p className="text-sm text-zinc-400">12 hours • 50 credits</p>
                  <p className="text-xs text-zinc-500 mt-2">3x visibility multiplier</p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Power-Ups */}
          <TabsContent value="powerups" className="space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-black mb-2">POWER <span className="text-yellow-500">UPS</span></h2>
              <p className="text-zinc-400">Strategic advantages for the arena</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-4">
              <div className="glass-heavy rounded-lg p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 rounded-full bg-blue-600/20 flex items-center justify-center mx-auto mb-2">
                    <Shield className="w-8 h-8 text-blue-500" />
                  </div>
                  <h3 className="text-xl font-bold">Shield</h3>
                  <p className="text-sm text-zinc-400">Protect from downvotes</p>
                </div>
                <p className="text-xs text-zinc-500 mb-4 text-center">
                  1 hour protection • Score can't drop
                </p>
                <p className="text-2xl font-black text-center mb-4">$4.99 <span className="text-sm text-zinc-500">/ 3 pack</span></p>
                <Button
                  onClick={() => handlePurchase("powerup_shield")}
                  disabled={loading === "powerup_shield"}
                  data-testid="buy-shield-btn"
                  className="w-full btn-secondary"
                >
                  {loading === "powerup_shield" ? "Processing..." : "Buy Pack"}
                </Button>
              </div>

              <div className="glass-heavy rounded-lg p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 rounded-full bg-yellow-600/20 flex items-center justify-center mx-auto mb-2">
                    <Eye className="w-8 h-8 text-yellow-500" />
                  </div>
                  <h3 className="text-xl font-bold">Spotlight</h3>
                  <p className="text-sm text-zinc-400">Pin to top of feed</p>
                </div>
                <p className="text-xs text-zinc-500 mb-4 text-center">
                  1 hour spotlight • Maximum exposure
                </p>
                <p className="text-2xl font-black text-center mb-4">$7.99 <span className="text-sm text-zinc-500">/ 3 pack</span></p>
                <Button
                  onClick={() => handlePurchase("powerup_spotlight")}
                  disabled={loading === "powerup_spotlight"}
                  data-testid="buy-spotlight-btn"
                  className="w-full btn-secondary"
                >
                  {loading === "powerup_spotlight" ? "Processing..." : "Buy Pack"}
                </Button>
              </div>

              <div className="glass-heavy rounded-lg p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 rounded-full bg-orange-600/20 flex items-center justify-center mx-auto mb-2">
                    <Zap className="w-8 h-8 text-orange-500" />
                  </div>
                  <h3 className="text-xl font-bold">Visibility Surge</h3>
                  <p className="text-sm text-zinc-400">2x exposure weight</p>
                </div>
                <p className="text-xs text-zinc-500 mb-4 text-center">
                  2 hour surge • All posts boosted
                </p>
                <p className="text-2xl font-black text-center mb-4">$4.99 <span className="text-sm text-zinc-500">/ 3 pack</span></p>
                <Button
                  onClick={() => handlePurchase("powerup_surge")}
                  disabled={loading === "powerup_surge"}
                  data-testid="buy-surge-btn"
                  className="w-full btn-secondary"
                >
                  {loading === "powerup_surge" ? "Processing..." : "Buy Pack"}
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Elite Subscription */}
          <TabsContent value="elite" className="space-y-4">
            <div className="glass-heavy rounded-lg p-8 border-2 border-yellow-600/50 glow-gold">
              <div className="text-center mb-8">
                <Crown className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                <h2 className="text-3xl font-black mb-2">ELITE <span className="text-yellow-500">MEMBERSHIP</span></h2>
                <p className="text-zinc-400">Unlock the full power of the arena</p>
              </div>

              {user?.subscription_tier === "elite" ? (
                <div className="text-center py-8">
                  <div className="w-20 h-20 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-4">
                    <Check className="w-10 h-10 text-green-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-green-500">You're Elite!</h3>
                  <p className="text-zinc-400">Enjoy unlimited access to all features</p>
                </div>
              ) : (
                <>
                  <div className="grid md:grid-cols-2 gap-6 mb-8">
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center mt-0.5">
                          <Check className="w-4 h-4 text-green-500" />
                        </div>
                        <div>
                          <p className="font-bold">Unlimited AI Generations</p>
                          <p className="text-sm text-zinc-500">No daily limits</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center mt-0.5">
                          <Check className="w-4 h-4 text-green-500" />
                        </div>
                        <div>
                          <p className="font-bold">Premium Tones</p>
                          <p className="text-sm text-zinc-500">Dark Psychology, Elite Smooth & more</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center mt-0.5">
                          <Check className="w-4 h-4 text-green-500" />
                        </div>
                        <div>
                          <p className="font-bold">Unlimited LooksMax</p>
                          <p className="text-sm text-zinc-500">Full facial analysis</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center mt-0.5">
                          <Check className="w-4 h-4 text-green-500" />
                        </div>
                        <div>
                          <p className="font-bold">5 Active Public Posts</p>
                          <p className="text-sm text-zinc-500">More chances to win</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center mt-0.5">
                          <Check className="w-4 h-4 text-green-500" />
                        </div>
                        <div>
                          <p className="font-bold">Advanced Analytics</p>
                          <p className="text-sm text-zinc-500">Track your performance</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center mt-0.5">
                          <Check className="w-4 h-4 text-green-500" />
                        </div>
                        <div>
                          <p className="font-bold">Elite Badge</p>
                          <p className="text-sm text-zinc-500">Show your status</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-4xl font-black mb-2">$14.99<span className="text-lg text-zinc-500">/month</span></p>
                    <Button
                      onClick={() => handlePurchase("elite_monthly")}
                      disabled={loading === "elite_monthly"}
                      data-testid="buy-elite-btn"
                      className="btn-primary px-12 py-6 text-lg"
                    >
                      {loading === "elite_monthly" ? "Processing..." : "Upgrade to Elite"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Store;
