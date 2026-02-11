import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, API } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { 
  Flame, Zap, ArrowLeft, Send, Image, Lock, Crown, 
  Sparkles, Eye, EyeOff, Upload, X, Star
} from "lucide-react";

const TONES = [
  { id: "standard", name: "Standard", description: "Friendly & helpful", premium: false },
  { id: "dark_psychology", name: "Dark Psychology", description: "Strategic & Machiavellian", premium: true },
  { id: "elite_smooth", name: "Elite Smooth", description: "Suave & charming", premium: true },
  { id: "high_status", name: "High Status", description: "Abundance mindset", premium: true },
  { id: "mystery_mode", name: "Mystery Mode", description: "Enigmatic & intriguing", premium: true },
];

const Generator = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState("standard");
  const [isPublic, setIsPublic] = useState(true);
  const [postType, setPostType] = useState("dating_advice");
  const [imageBase64, setImageBase64] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const token = localStorage.getItem("token");

  const isPremium = user?.subscription_tier === "premium" || user?.subscription_tier === "elite";
  const remainingGenerations = user?.subscription_tier === "elite" 
    ? "Unlimited" 
    : `${5 - (user?.daily_generation_count || 0)} left today`;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please upload a JPEG, PNG, or WEBP image");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target.result.split(",")[1];
      setImageBase64(base64);
      setImagePreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageBase64(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    if (postType === "looksmax" && !imageBase64) {
      toast.error("Please upload an image for LooksMax analysis");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await axios.post(
        `${API}/ai/generate`,
        {
          prompt,
          tone,
          post_type: postType,
          image_base64: imageBase64,
          is_public: isPublic
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        }
      );

      setResult(response.data);
      await refreshUser();
      toast.success("AI response generated!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-heavy border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          
          <div className="flex items-center gap-2">
            <Zap className="w-6 h-6 text-red-600" />
            <span className="font-bold">AI GENERATOR</span>
          </div>
          
          <div className="text-sm text-zinc-400">
            {remainingGenerations}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Input Panel */}
          <div className="glass-heavy rounded-lg p-6">
            <Tabs defaultValue="dating_advice" className="mb-6" onValueChange={setPostType}>
              <TabsList className="grid w-full grid-cols-2 bg-zinc-900">
                <TabsTrigger value="dating_advice" data-testid="dating-tab" className="data-[state=active]:bg-red-600">
                  <Sparkles className="w-4 h-4 mr-2" /> Dating Advice
                </TabsTrigger>
                <TabsTrigger value="looksmax" data-testid="looksmax-tab" className="data-[state=active]:bg-red-600">
                  <Star className="w-4 h-4 mr-2" /> LooksMax
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* LooksMax Image Upload */}
              {postType === "looksmax" && (
                <div className="space-y-2">
                  <Label className="text-zinc-300">Upload Your Photo</Label>
                  <div 
                    className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      imagePreview ? "border-red-600/50" : "border-zinc-700 hover:border-zinc-600"
                    }`}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {imagePreview ? (
                      <div className="relative inline-block">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="max-h-48 rounded-lg mx-auto"
                        />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeImage(); }}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 rounded-full flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="py-4">
                        <Upload className="w-10 h-10 text-zinc-500 mx-auto mb-2" />
                        <p className="text-zinc-400">Click to upload image</p>
                        <p className="text-xs text-zinc-500 mt-1">JPEG, PNG, or WEBP</p>
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                    data-testid="image-upload-input"
                  />
                  {!isPremium && user?.looksmax_uses >= 1 && (
                    <p className="text-xs text-yellow-500 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Free limit reached. Upgrade for unlimited LooksMax.
                    </p>
                  )}
                </div>
              )}

              {/* Prompt */}
              <div className="space-y-2">
                <Label htmlFor="prompt" className="text-zinc-300">
                  {postType === "looksmax" ? "What would you like analyzed?" : "Your Situation"}
                </Label>
                <Textarea
                  id="prompt"
                  data-testid="prompt-input"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={postType === "looksmax" 
                    ? "Analyze my appearance and give me style advice..." 
                    : "She hasn't texted back in 3 days..."
                  }
                  className="min-h-[120px] bg-zinc-900/50 border-zinc-700 focus:border-red-600"
                  required
                />
              </div>

              {/* Tone Selection */}
              <div className="space-y-2">
                <Label className="text-zinc-300">Response Tone</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger data-testid="tone-select" className="bg-zinc-900/50 border-zinc-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-700">
                    {TONES.map((t) => (
                      <SelectItem 
                        key={t.id} 
                        value={t.id}
                        disabled={t.premium && !isPremium}
                        className="flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          {t.name}
                          {t.premium && !isPremium && <Lock className="w-3 h-3 text-zinc-500" />}
                          {t.premium && isPremium && <Crown className="w-3 h-3 text-yellow-500" />}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-zinc-500">
                  {TONES.find(t => t.id === tone)?.description}
                </p>
              </div>

              {/* Visibility Toggle */}
              <div className="flex items-center justify-between p-4 bg-zinc-900/50 rounded-lg">
                <div className="flex items-center gap-3">
                  {isPublic ? (
                    <Eye className="w-5 h-5 text-green-500" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-zinc-500" />
                  )}
                  <div>
                    <p className="font-medium">{isPublic ? "Public Post" : "Private Post"}</p>
                    <p className="text-xs text-zinc-500">
                      {isPublic ? "Visible on feed, can earn votes" : "Only you can see this"}
                    </p>
                  </div>
                </div>
                <Switch
                  data-testid="visibility-toggle"
                  checked={isPublic}
                  onCheckedChange={setIsPublic}
                />
              </div>

              <Button
                type="submit"
                data-testid="generate-submit-btn"
                className="w-full btn-primary py-6"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                    GENERATING...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 mr-2" /> GENERATE
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Result Panel */}
          <div className="glass-heavy rounded-lg p-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-500" /> AI Response
            </h3>
            
            {result ? (
              <div className="space-y-4">
                <div className="bg-zinc-900/50 rounded-lg p-4 border border-zinc-800">
                  <p className="text-zinc-200 whitespace-pre-wrap">{result.ai_response}</p>
                </div>
                
                <div className="flex items-center justify-between text-sm text-zinc-500">
                  <span>Post ID: {result.post_id}</span>
                  <span>Remaining: {result.remaining_generations}</span>
                </div>
                
                <div className="flex gap-3">
                  <Link to="/dashboard" className="flex-1">
                    <Button className="w-full btn-secondary">
                      View in Feed
                    </Button>
                  </Link>
                  <Button 
                    onClick={() => {
                      setResult(null);
                      setPrompt("");
                      removeImage();
                    }}
                    className="btn-primary"
                  >
                    New
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Zap className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
                <p className="text-zinc-500">
                  {loading ? "AI is thinking..." : "Your AI response will appear here"}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Tips Section */}
        <div className="mt-8 glass-heavy rounded-lg p-6">
          <h3 className="font-bold mb-4">Pro Tips</h3>
          <ul className="grid md:grid-cols-2 gap-3 text-sm text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-red-500">•</span>
              Be specific about your situation for better advice
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-500">•</span>
              Public posts can earn votes and boost your ranking
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-500">•</span>
              Premium tones unlock unique perspectives
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-500">•</span>
              LooksMax images are stored for 30 days
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
};

export default Generator;
