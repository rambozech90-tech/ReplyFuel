import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth, API } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { 
  Flame, ArrowLeft, User, Crown, Trophy, Star, 
  ThumbsUp, ThumbsDown, Calendar, Rocket, Shield
} from "lucide-react";

const Profile = () => {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [rank, setRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");

  const isOwnProfile = currentUser?.user_id === userId;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get(`${API}/user/${userId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          withCredentials: true
        });
        setProfile(response.data.user);
        setPosts(response.data.posts);
        setRank(response.data.rank);
      } catch (error) {
        toast.error("User not found");
        navigate(-1);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-heavy border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          
          <span className="font-bold">PROFILE</span>
          
          {isOwnProfile && (
            <Link to="/settings">
              <Button variant="ghost" size="sm" className="text-zinc-400">
                Edit
              </Button>
            </Link>
          )}
          {!isOwnProfile && <div className="w-16"></div>}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="glass-heavy rounded-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            {/* Avatar */}
            <div className={`relative w-24 h-24 md:w-32 md:h-32 rounded-full bg-zinc-700 flex items-center justify-center overflow-hidden ${
              profile.profile_theme || ""
            } ${profile.crown_design || ""}`}>
              {profile.picture ? (
                <img src={profile.picture} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 md:w-16 md:h-16 text-zinc-400" />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                <h1 className="text-2xl md:text-3xl font-black">{profile.username}</h1>
                {profile.subscription_tier === "elite" && (
                  <span className="px-2 py-1 bg-yellow-600/20 text-yellow-500 text-xs rounded-full flex items-center gap-1">
                    <Crown className="w-3 h-3" /> ELITE
                  </span>
                )}
                {profile.cosmetic_badge && (
                  <span className="text-yellow-500">
                    {profile.cosmetic_badge === "crown" && <Crown className="w-5 h-5" />}
                    {profile.cosmetic_badge === "fire" && <Flame className="w-5 h-5" />}
                    {profile.cosmetic_badge === "diamond" && <Star className="w-5 h-5" />}
                  </span>
                )}
              </div>
              
              <p className="text-zinc-400 mb-4">
                Member since {new Date(profile.created_at).toLocaleDateString()}
              </p>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-zinc-900/50 rounded-lg">
                  <p className="text-2xl font-black text-yellow-500">#{rank}</p>
                  <p className="text-xs text-zinc-500">Rank</p>
                </div>
                <div className="text-center p-3 bg-zinc-900/50 rounded-lg">
                  <p className="text-2xl font-black">{profile.weekly_votes || 0}</p>
                  <p className="text-xs text-zinc-500">Weekly</p>
                </div>
                <div className="text-center p-3 bg-zinc-900/50 rounded-lg">
                  <p className="text-2xl font-black">{profile.total_votes || 0}</p>
                  <p className="text-xs text-zinc-500">Total</p>
                </div>
              </div>
            </div>
          </div>

          {/* Cosmetics Display */}
          {(profile.profile_theme || profile.cosmetic_badge || profile.crown_design) && (
            <div className="mt-6 pt-6 border-t border-zinc-700">
              <p className="text-xs text-zinc-500 mb-3 uppercase tracking-wider">Equipped Cosmetics</p>
              <div className="flex flex-wrap gap-2">
                {profile.profile_theme && (
                  <span className="px-3 py-1 bg-zinc-800 rounded-full text-sm flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full ${profile.profile_theme}`}></div>
                    {profile.profile_theme.replace("-", " ")}
                  </span>
                )}
                {profile.cosmetic_badge && (
                  <span className="px-3 py-1 bg-zinc-800 rounded-full text-sm">
                    Badge: {profile.cosmetic_badge}
                  </span>
                )}
                {profile.crown_design && (
                  <span className="px-3 py-1 bg-zinc-800 rounded-full text-sm">
                    Crown: {profile.crown_design.replace("-", " ")}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Posts */}
        <div className="glass-heavy rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" /> Recent Posts
          </h2>

          {posts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-zinc-500">No public posts yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <div 
                  key={post.post_id} 
                  className={`p-4 bg-zinc-900/50 rounded-lg border border-zinc-800 ${
                    post.is_boosted ? "border-red-600/50" : ""
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-xs uppercase ${
                      post.tone === "dark_psychology" ? "bg-purple-600/20 text-purple-400" :
                      post.tone === "elite_smooth" ? "bg-blue-600/20 text-blue-400" :
                      post.tone === "high_status" ? "bg-yellow-600/20 text-yellow-400" :
                      post.tone === "mystery_mode" ? "bg-pink-600/20 text-pink-400" :
                      "bg-zinc-700 text-zinc-400"
                    }`}>
                      {post.tone.replace("_", " ")}
                    </span>
                    {post.post_type === "looksmax" && (
                      <span className="px-2 py-0.5 rounded text-xs uppercase bg-green-600/20 text-green-400">
                        LooksMax
                      </span>
                    )}
                    {post.is_boosted && (
                      <span className="px-2 py-0.5 rounded text-xs bg-red-600/20 text-red-400 flex items-center gap-1">
                        <Rocket className="w-3 h-3" /> Boosted
                      </span>
                    )}
                  </div>
                  
                  <p className="text-sm text-zinc-400 mb-2">"{post.content}"</p>
                  <p className="text-zinc-200 text-sm line-clamp-3">{post.ai_response}</p>
                  
                  <div className="flex items-center gap-4 mt-3 text-sm text-zinc-500">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="w-4 h-4" /> {post.upvotes}
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsDown className="w-4 h-4" /> {post.downvotes}
                    </span>
                    <span>Score: {post.score}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Profile;
