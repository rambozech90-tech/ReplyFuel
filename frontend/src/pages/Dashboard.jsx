import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, API } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { 
  Flame, Trophy, Zap, Plus, ThumbsUp, ThumbsDown, 
  Rocket, Eye, Shield, Crown, Home, BarChart3, 
  ShoppingBag, Settings, User, LogOut, TrendingUp, Clock, Star, AlertTriangle
} from "lucide-react";

// Mobile Navigation Component
const MobileNav = () => {
  const { user } = useAuth();
  
  return (
    <nav className="mobile-nav md:hidden py-3 px-4">
      <div className="flex items-center justify-around">
        <Link to="/dashboard" className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <Home className="w-5 h-5" />
          <span className="text-xs">Feed</span>
        </Link>
        <Link to="/generate" className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <Zap className="w-5 h-5" />
          <span className="text-xs">Generate</span>
        </Link>
        <Link to="/leaderboard" className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <Trophy className="w-5 h-5" />
          <span className="text-xs">Ranks</span>
        </Link>
        <Link to="/store" className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <ShoppingBag className="w-5 h-5" />
          <span className="text-xs">Store</span>
        </Link>
        <Link to={`/profile/${user?.user_id}`} className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <User className="w-5 h-5" />
          <span className="text-xs">Profile</span>
        </Link>
      </div>
    </nav>
  );
};

// Post Card Component
const PostCard = ({ post, onVote, currentUserId }) => {
  const [voting, setVoting] = useState(false);
  
  const handleVote = async (voteType) => {
    if (voting) return;
    setVoting(true);
    await onVote(post.post_id, voteType);
    setVoting(false);
  };

  const isUpvoted = post.user_vote === "upvote";
  const isDownvoted = post.user_vote === "downvote";
  
  return (
    <div 
      className={`glass-heavy rounded-lg p-5 card-interactive relative ${
        post.is_boosted ? "boosted-post" : ""
      } ${post.spotlight_end_time ? "spotlight-post" : ""}`}
      data-testid={`post-card-${post.post_id}`}
    >
      {/* Shield indicator */}
      {post.shield_end_time && (
        <div className="absolute top-3 right-3">
          <Shield className="w-5 h-5 text-blue-400" />
        </div>
      )}
      
      {/* Boost indicator */}
      {post.is_boosted && (
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 bg-red-600/20 rounded-full boost-indicator">
          <Rocket className="w-4 h-4 text-red-500" />
          <span className="text-xs text-red-400">{post.boost_multiplier}x</span>
        </div>
      )}
      
      {/* User info */}
      <div className="flex items-center gap-3 mb-4">
        <Link to={`/profile/${post.user_id}`}>
          <div className={`w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center overflow-hidden relative ${
            post.user_cosmetics?.profile_theme || ""
          } ${post.user_cosmetics?.crown_design || ""}`}>
            {post.user_cosmetics?.picture ? (
              <img src={post.user_cosmetics.picture} alt="" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-zinc-400" />
            )}
          </div>
        </Link>
        <div>
          <Link to={`/profile/${post.user_id}`} className="font-bold hover:text-red-500 flex items-center gap-2">
            {post.username}
            {post.user_cosmetics?.cosmetic_badge && (
              <span className="text-yellow-500">
                {post.user_cosmetics.cosmetic_badge === "crown" && <Crown className="w-4 h-4" />}
                {post.user_cosmetics.cosmetic_badge === "fire" && <Flame className="w-4 h-4" />}
                {post.user_cosmetics.cosmetic_badge === "diamond" && <Star className="w-4 h-4" />}
              </span>
            )}
          </Link>
          <p className="text-xs text-zinc-500 flex items-center gap-1">
            <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase ${
              post.tone === "dark_psychology" ? "bg-purple-600/20 text-purple-400" :
              post.tone === "elite_smooth" ? "bg-blue-600/20 text-blue-400" :
              post.tone === "high_status" ? "bg-yellow-600/20 text-yellow-400" :
              post.tone === "mystery_mode" ? "bg-pink-600/20 text-pink-400" :
              "bg-zinc-700 text-zinc-400"
            }`}>
              {post.tone.replace("_", " ")}
            </span>
            {post.post_type === "looksmax" && (
              <span className="px-1.5 py-0.5 rounded text-[10px] uppercase bg-green-600/20 text-green-400">
                LooksMax
              </span>
            )}
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="mb-4">
        <p className="text-zinc-400 text-sm mb-2">Prompt: "{post.content}"</p>
        {post.image_url && (
          <img 
            src={`${process.env.REACT_APP_BACKEND_URL}${post.image_url}`} 
            alt="LooksMax" 
            className="w-full max-w-xs rounded-lg mb-3 opacity-90"
          />
        )}
        <div className="bg-zinc-900/50 rounded-lg p-4 border border-zinc-800">
          <p className="text-zinc-200 whitespace-pre-wrap">{post.ai_response}</p>
        </div>
      </div>
      
      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleVote("upvote")}
            disabled={voting || post.user_id === currentUserId}
            data-testid={`upvote-btn-${post.post_id}`}
            className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              isUpvoted 
                ? "bg-green-600/20 text-green-400" 
                : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
            } ${post.user_id === currentUserId ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <ThumbsUp className={`w-4 h-4 ${isUpvoted ? "vote-animation" : ""}`} />
            <span>{post.upvotes}</span>
          </button>
          
          <button
            onClick={() => handleVote("downvote")}
            disabled={voting || post.user_id === currentUserId}
            data-testid={`downvote-btn-${post.post_id}`}
            className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
              isDownvoted 
                ? "bg-red-600/20 text-red-400" 
                : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
            } ${post.user_id === currentUserId ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <ThumbsDown className={`w-4 h-4 ${isDownvoted ? "vote-animation" : ""}`} />
            <span>{post.downvotes}</span>
          </button>
        </div>
        
        <div className="flex items-center gap-2 text-zinc-500">
          <span className="text-sm font-mono">Score: {post.score}</span>
        </div>
      </div>
    </div>
  );
};

// FOMO Banner Component
const FOMOBanner = ({ triggers }) => {
  if (!triggers || triggers.length === 0) return null;
  
  return (
    <div className="bg-red-600/20 border border-red-600/30 rounded-lg p-4 mb-6">
      <div className="flex items-center gap-2 mb-2">
        <AlertTriangle className="w-5 h-5 text-red-500" />
        <span className="font-bold text-red-400">ALERT</span>
      </div>
      {triggers.map((trigger, i) => (
        <p key={i} className="text-sm text-zinc-300">{trigger.message}</p>
      ))}
      <Link to="/store">
        <Button className="mt-3 btn-primary text-sm px-4 py-2">
          Unlock Elite Power
        </Button>
      </Link>
    </div>
  );
};

const Dashboard = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedType, setFeedType] = useState("trending");
  const [myRank, setMyRank] = useState(null);
  const [fomoTriggers, setFomoTriggers] = useState([]);
  const token = localStorage.getItem("token");

  const fetchFeed = async (type) => {
    try {
      const response = await axios.get(`${API}/posts/feed`, {
        params: { feed_type: type },
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setPosts(response.data.posts);
    } catch (error) {
      console.error("Feed error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRank = async () => {
    try {
      const response = await axios.get(`${API}/leaderboard/my-rank`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setMyRank(response.data);
    } catch (error) {
      console.error("Rank error:", error);
    }
  };

  const checkFOMO = async () => {
    try {
      const response = await axios.get(`${API}/fomo/check`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setFomoTriggers(response.data.triggers);
    } catch (error) {
      console.error("FOMO error:", error);
    }
  };

  useEffect(() => {
    fetchFeed(feedType);
    fetchMyRank();
    checkFOMO();
  }, [feedType]);

  const handleVote = async (postId, voteType) => {
    try {
      await axios.post(
        `${API}/vote`,
        { post_id: postId, vote_type: voteType },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          withCredentials: true
        }
      );
      fetchFeed(feedType);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Vote failed");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-heavy border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Flame className="w-7 h-7 text-red-600" />
            <span className="font-bold text-lg hidden sm:block">DATING ARENA</span>
          </Link>
          
          <div className="flex items-center gap-3">
            {/* Stats */}
            <div className="hidden md:flex items-center gap-4 mr-4">
              <div className="flex items-center gap-2 px-3 py-1 bg-zinc-800 rounded-full">
                <Trophy className="w-4 h-4 text-yellow-500" />
                <span className="text-sm">#{myRank?.weekly_rank || "-"}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-zinc-800 rounded-full">
                <Rocket className="w-4 h-4 text-red-500" />
                <span className="text-sm">{user?.boost_credits || 0}</span>
              </div>
            </div>
            
            <Link to="/generate">
              <Button data-testid="generate-btn" className="btn-primary px-4 py-2 text-sm">
                <Plus className="w-4 h-4 mr-1" /> Generate
              </Button>
            </Link>
            
            <div className="hidden md:flex items-center gap-2">
              <Link to="/store">
                <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white">
                  <ShoppingBag className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/settings">
                <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white">
                  <Settings className="w-5 h-5" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleLogout}
                data-testid="logout-btn"
                className="text-zinc-400 hover:text-white"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* FOMO Banner */}
        <FOMOBanner triggers={fomoTriggers} />
        
        {/* User Stats Card */}
        <div className="glass-heavy rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-full bg-zinc-700 flex items-center justify-center overflow-hidden ${
                user?.profile_theme || ""
              }`}>
                {user?.picture ? (
                  <img src={user.picture} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-zinc-400" />
                )}
              </div>
              <div>
                <h2 className="font-bold">{user?.username}</h2>
                <p className="text-sm text-zinc-400">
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
            <div className="text-right">
              <p className="text-2xl font-black text-yellow-500">#{myRank?.weekly_rank || "-"}</p>
              <p className="text-xs text-zinc-500">Weekly Rank</p>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-zinc-700">
            <div className="text-center">
              <p className="text-xl font-bold">{user?.weekly_votes || 0}</p>
              <p className="text-xs text-zinc-500">Weekly Votes</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold">{user?.total_votes || 0}</p>
              <p className="text-xs text-zinc-500">Total Votes</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold">{user?.boost_credits || 0}</p>
              <p className="text-xs text-zinc-500">Boost Credits</p>
            </div>
          </div>
        </div>

        {/* Feed Tabs */}
        <Tabs defaultValue="trending" className="mb-6" onValueChange={setFeedType}>
          <TabsList className="grid w-full grid-cols-3 bg-zinc-900">
            <TabsTrigger value="trending" data-testid="trending-tab" className="data-[state=active]:bg-red-600">
              <TrendingUp className="w-4 h-4 mr-2" /> Trending
            </TabsTrigger>
            <TabsTrigger value="latest" data-testid="latest-tab" className="data-[state=active]:bg-red-600">
              <Clock className="w-4 h-4 mr-2" /> Latest
            </TabsTrigger>
            <TabsTrigger value="top" data-testid="top-tab" className="data-[state=active]:bg-red-600">
              <Star className="w-4 h-4 mr-2" /> Top
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Posts */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-heavy rounded-lg p-5 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-zinc-700"></div>
                  <div className="space-y-2">
                    <div className="h-4 w-24 bg-zinc-700 rounded"></div>
                    <div className="h-3 w-16 bg-zinc-700 rounded"></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-full bg-zinc-700 rounded"></div>
                  <div className="h-4 w-3/4 bg-zinc-700 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12">
            <Zap className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Posts Yet</h3>
            <p className="text-zinc-400 mb-4">Be the first to generate dating advice!</p>
            <Link to="/generate">
              <Button className="btn-primary">Generate Now</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4" data-testid="posts-feed">
            {posts.map((post) => (
              <PostCard 
                key={post.post_id} 
                post={post} 
                onVote={handleVote}
                currentUserId={user?.user_id}
              />
            ))}
          </div>
        )}
      </main>

      {/* Mobile Navigation */}
      <MobileNav />
    </div>
  );
};

export default Dashboard;
