import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth, API } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { 
  ArrowLeft, User, Trash2, Shield, Rocket, Eye, 
  Crown, Flame, Star, Sparkles
} from "lucide-react";

const Settings = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [myPosts, setMyPosts] = useState([]);
  const [inventory, setInventory] = useState({ shield: 0, spotlight: 0, visibility_surge: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedBoostPost, setSelectedBoostPost] = useState("");
  const [selectedBoostTier, setSelectedBoostTier] = useState("1");
  const [applyingBoost, setApplyingBoost] = useState(false);
  const [applyingPowerUp, setApplyingPowerUp] = useState(null);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [postsRes, inventoryRes] = await Promise.all([
          axios.get(`${API}/posts/my`, {
            headers: { Authorization: `Bearer ${token}` },
            withCredentials: true
          }),
          axios.get(`${API}/user/inventory`, {
            headers: { Authorization: `Bearer ${token}` },
            withCredentials: true
          })
        ]);
        setMyPosts(postsRes.data.posts);
        setInventory(inventoryRes.data);
      } catch (error) {
        console.error("Fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    
    try {
      await axios.delete(`${API}/posts/${postId}`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true
      });
      setMyPosts(posts => posts.filter(p => p.post_id !== postId));
      toast.success("Post deleted");
    } catch (error) {
      toast.error("Failed to delete post");
    }
  };

  const handleApplyBoost = async () => {
    if (!selectedBoostPost) {
      toast.error("Select a post to boost");
      return;
    }
    
    setApplyingBoost(true);
    try {
      await axios.post(
        `${API}/boost/apply`,
        { post_id: selectedBoostPost, boost_tier: parseInt(selectedBoostTier) },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        }
      );
      toast.success("Boost applied!");
      await refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to apply boost");
    } finally {
      setApplyingBoost(false);
    }
  };

  const handleApplyPowerUp = async (powerUpType, postId = null) => {
    setApplyingPowerUp(powerUpType);
    try {
      await axios.post(
        `${API}/powerup/apply`,
        { power_up_type: powerUpType, post_id: postId },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true
        }
      );
      toast.success(`${powerUpType.replace("_", " ")} activated!`);
      setInventory(inv => ({ ...inv, [powerUpType]: inv[powerUpType] - 1 }));
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to apply power-up");
    } finally {
      setApplyingPowerUp(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-heavy border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          
          <span className="font-bold">SETTINGS</span>
          
          <div className="w-16"></div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Profile Section */}
        <div className="glass-heavy rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-red-500" /> Profile
          </h2>
          
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-full bg-zinc-700 flex items-center justify-center overflow-hidden">
              {user?.picture ? (
                <img src={user.picture} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8 text-zinc-400" />
              )}
            </div>
            <div>
              <p className="font-bold text-lg">{user?.username}</p>
              <p className="text-zinc-400 text-sm">{user?.email}</p>
              <p className="text-xs text-zinc-500 flex items-center gap-1 mt-1">
                {user?.subscription_tier === "elite" ? (
                  <span className="text-yellow-500 flex items-center gap-1">
                    <Crown className="w-3 h-3" /> Elite Member
                  </span>
                ) : (
                  "Free Tier"
                )}
              </p>
            </div>
          </div>

          <Button onClick={handleLogout} variant="destructive" data-testid="settings-logout-btn">
            Logout
          </Button>
        </div>

        {/* Apply Boost Section */}
        <div className="glass-heavy rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Rocket className="w-5 h-5 text-red-500" /> Apply Boost
          </h2>
          
          <p className="text-zinc-400 text-sm mb-4">
            Boost Credits: <span className="text-white font-bold">{user?.boost_credits || 0}</span>
          </p>

          {myPosts.filter(p => p.is_public).length === 0 ? (
            <p className="text-zinc-500">No public posts to boost</p>
          ) : (
            <div className="space-y-4">
              <Select value={selectedBoostPost} onValueChange={setSelectedBoostPost}>
                <SelectTrigger data-testid="boost-post-select" className="bg-zinc-900/50 border-zinc-700">
                  <SelectValue placeholder="Select a post" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700">
                  {myPosts.filter(p => p.is_public).map((post) => (
                    <SelectItem key={post.post_id} value={post.post_id}>
                      {post.content.substring(0, 40)}...
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedBoostTier} onValueChange={setSelectedBoostTier}>
                <SelectTrigger data-testid="boost-tier-select" className="bg-zinc-900/50 border-zinc-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700">
                  <SelectItem value="1">1x Boost (2hrs) - 10 credits</SelectItem>
                  <SelectItem value="3">3x Boost (6hrs) - 25 credits</SelectItem>
                  <SelectItem value="5">5x Boost (12hrs) - 50 credits</SelectItem>
                </SelectContent>
              </Select>

              <Button
                onClick={handleApplyBoost}
                disabled={applyingBoost || !selectedBoostPost}
                data-testid="apply-boost-btn"
                className="btn-primary"
              >
                {applyingBoost ? "Applying..." : "Apply Boost"}
              </Button>
            </div>
          )}
        </div>

        {/* Power-Ups Section */}
        <div className="glass-heavy rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" /> Power-Ups
          </h2>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Shield */}
            <div className="p-4 bg-zinc-900/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Shield className="w-6 h-6 text-blue-500" />
                <span className="text-sm font-bold">{inventory.shield}x</span>
              </div>
              <p className="font-bold text-sm mb-1">Shield</p>
              <p className="text-xs text-zinc-500 mb-3">Protect a post from downvotes</p>
              
              {inventory.shield > 0 && myPosts.filter(p => p.is_public).length > 0 && (
                <Select onValueChange={(postId) => handleApplyPowerUp("shield", postId)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-xs">
                    <SelectValue placeholder="Apply to post..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-700">
                    {myPosts.filter(p => p.is_public).map((post) => (
                      <SelectItem key={post.post_id} value={post.post_id}>
                        {post.content.substring(0, 30)}...
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Spotlight */}
            <div className="p-4 bg-zinc-900/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Eye className="w-6 h-6 text-yellow-500" />
                <span className="text-sm font-bold">{inventory.spotlight}x</span>
              </div>
              <p className="font-bold text-sm mb-1">Spotlight</p>
              <p className="text-xs text-zinc-500 mb-3">Pin post to top of feed</p>
              
              {inventory.spotlight > 0 && myPosts.filter(p => p.is_public).length > 0 && (
                <Select onValueChange={(postId) => handleApplyPowerUp("spotlight", postId)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-xs">
                    <SelectValue placeholder="Apply to post..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-700">
                    {myPosts.filter(p => p.is_public).map((post) => (
                      <SelectItem key={post.post_id} value={post.post_id}>
                        {post.content.substring(0, 30)}...
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Visibility Surge */}
            <div className="p-4 bg-zinc-900/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Flame className="w-6 h-6 text-orange-500" />
                <span className="text-sm font-bold">{inventory.visibility_surge}x</span>
              </div>
              <p className="font-bold text-sm mb-1">Visibility Surge</p>
              <p className="text-xs text-zinc-500 mb-3">2x exposure for all posts</p>
              
              {inventory.visibility_surge > 0 && (
                <Button
                  onClick={() => handleApplyPowerUp("visibility_surge")}
                  disabled={applyingPowerUp === "visibility_surge"}
                  size="sm"
                  className="w-full btn-secondary text-xs"
                >
                  Activate
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* My Posts Section */}
        <div className="glass-heavy rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" /> My Posts ({myPosts.length})
          </h2>

          {myPosts.length === 0 ? (
            <p className="text-zinc-500">No posts yet</p>
          ) : (
            <div className="space-y-3">
              {myPosts.map((post) => (
                <div 
                  key={post.post_id} 
                  className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        post.is_public ? "bg-green-600/20 text-green-400" : "bg-zinc-700 text-zinc-400"
                      }`}>
                        {post.is_public ? "Public" : "Private"}
                      </span>
                      {post.is_boosted && (
                        <span className="px-2 py-0.5 rounded text-xs bg-red-600/20 text-red-400">
                          Boosted
                        </span>
                      )}
                    </div>
                    <p className="text-sm truncate text-zinc-300">{post.content}</p>
                    <p className="text-xs text-zinc-500">
                      Score: {post.score} • ↑{post.upvotes} ↓{post.downvotes}
                    </p>
                  </div>
                  <Button
                    onClick={() => handleDeletePost(post.post_id)}
                    variant="ghost"
                    size="icon"
                    className="text-zinc-500 hover:text-red-500"
                    data-testid={`delete-post-${post.post_id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Settings;
