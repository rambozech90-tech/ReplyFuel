import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, API } from "@/App";
import axios from "axios";
import { 
  Flame, Trophy, Crown, Medal, ArrowLeft, User, 
  TrendingUp, Calendar, Star
} from "lucide-react";

const Leaderboard = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState("weekly");
  const token = localStorage.getItem("token");

  const fetchLeaderboard = async (tf) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/leaderboard`, {
        params: { timeframe: tf },
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setLeaderboard(response.data.leaderboard);
    } catch (error) {
      console.error("Leaderboard error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard(timeframe);
  }, [timeframe]);

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-700" />;
    return <span className="w-6 h-6 flex items-center justify-center text-zinc-500 font-mono">#{rank}</span>;
  };

  const getRowClass = (rank) => {
    if (rank === 1) return "leaderboard-row-1";
    if (rank === 2) return "leaderboard-row-2";
    if (rank === 3) return "leaderboard-row-3";
    if (rank >= 40 && rank <= 50) return "danger-zone";
    return "";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-heavy border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back</span>
          </Link>
          
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-500" />
            <span className="font-bold">LEADERBOARD</span>
          </div>
          
          <div className="w-16"></div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Hero */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-black mb-2">
            TOP <span className="text-yellow-500">PLAYERS</span>
          </h1>
          <p className="text-zinc-400">
            The best dating advisors in the arena
          </p>
        </div>

        {/* Timeframe Tabs */}
        <Tabs defaultValue="weekly" className="mb-8" onValueChange={setTimeframe}>
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 bg-zinc-900">
            <TabsTrigger value="weekly" data-testid="weekly-tab" className="data-[state=active]:bg-red-600">
              <Calendar className="w-4 h-4 mr-2" /> This Week
            </TabsTrigger>
            <TabsTrigger value="alltime" data-testid="alltime-tab" className="data-[state=active]:bg-red-600">
              <TrendingUp className="w-4 h-4 mr-2" /> All Time
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Top 3 Podium */}
        {!loading && leaderboard.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            {/* 2nd Place */}
            <div className="glass-heavy rounded-lg p-4 pt-8 text-center relative mt-8">
              <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                <div className="w-16 h-16 rounded-full bg-zinc-700 flex items-center justify-center border-4 border-gray-400 overflow-hidden">
                  {leaderboard[1]?.picture ? (
                    <img src={leaderboard[1].picture} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-zinc-400" />
                  )}
                </div>
              </div>
              <Medal className="w-8 h-8 text-gray-400 mx-auto mb-2 mt-4" />
              <Link to={`/profile/${leaderboard[1]?.user_id}`}>
                <p className="font-bold hover:text-red-500">{leaderboard[1]?.username}</p>
              </Link>
              <p className="text-2xl font-black text-gray-400">
                {timeframe === "weekly" ? leaderboard[1]?.weekly_votes : leaderboard[1]?.total_votes}
              </p>
              <p className="text-xs text-zinc-500">votes</p>
            </div>

            {/* 1st Place */}
            <div className="glass-heavy rounded-lg p-4 pt-8 text-center relative border-2 border-yellow-500/50 glow-gold">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2">
                <div className="w-20 h-20 rounded-full bg-zinc-700 flex items-center justify-center border-4 border-yellow-500 overflow-hidden relative">
                  {leaderboard[0]?.picture ? (
                    <img src={leaderboard[0].picture} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-10 h-10 text-zinc-400" />
                  )}
                </div>
                <Crown className="w-8 h-8 text-yellow-500 absolute -top-4 left-1/2 -translate-x-1/2" />
              </div>
              <Trophy className="w-10 h-10 text-yellow-500 mx-auto mb-2 mt-6" />
              <Link to={`/profile/${leaderboard[0]?.user_id}`}>
                <p className="font-bold text-lg hover:text-red-500">{leaderboard[0]?.username}</p>
              </Link>
              <p className="text-3xl font-black text-yellow-500">
                {timeframe === "weekly" ? leaderboard[0]?.weekly_votes : leaderboard[0]?.total_votes}
              </p>
              <p className="text-xs text-zinc-500">votes</p>
            </div>

            {/* 3rd Place */}
            <div className="glass-heavy rounded-lg p-4 pt-8 text-center relative mt-12">
              <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                <div className="w-14 h-14 rounded-full bg-zinc-700 flex items-center justify-center border-4 border-amber-700 overflow-hidden">
                  {leaderboard[2]?.picture ? (
                    <img src={leaderboard[2].picture} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-7 h-7 text-zinc-400" />
                  )}
                </div>
              </div>
              <Medal className="w-6 h-6 text-amber-700 mx-auto mb-2 mt-2" />
              <Link to={`/profile/${leaderboard[2]?.user_id}`}>
                <p className="font-bold text-sm hover:text-red-500">{leaderboard[2]?.username}</p>
              </Link>
              <p className="text-xl font-black text-amber-700">
                {timeframe === "weekly" ? leaderboard[2]?.weekly_votes : leaderboard[2]?.total_votes}
              </p>
              <p className="text-xs text-zinc-500">votes</p>
            </div>
          </div>
        )}

        {/* Full List */}
        <div className="glass-heavy rounded-lg overflow-hidden" data-testid="leaderboard-list">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600 mx-auto"></div>
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="p-12 text-center">
              <Trophy className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
              <p className="text-zinc-500">No players yet. Be the first!</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800">
              {leaderboard.map((entry) => (
                <Link 
                  key={entry.user_id} 
                  to={`/profile/${entry.user_id}`}
                  className={`flex items-center justify-between p-4 hover:bg-zinc-800/50 transition-colors ${getRowClass(entry.rank)} ${
                    user?.user_id === entry.user_id ? "bg-red-600/10 border-l-4 border-l-red-600" : ""
                  }`}
                  data-testid={`leaderboard-row-${entry.rank}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 flex justify-center">
                      {getRankIcon(entry.rank)}
                    </div>
                    <div className={`w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center overflow-hidden ${
                      entry.profile_theme || ""
                    } ${entry.crown_design || ""}`}>
                      {entry.picture ? (
                        <img src={entry.picture} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 text-zinc-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold flex items-center gap-2">
                        {entry.username}
                        {entry.subscription_tier === "elite" && (
                          <Crown className="w-4 h-4 text-yellow-500" />
                        )}
                        {entry.cosmetic_badge && (
                          <span className="text-yellow-500">
                            {entry.cosmetic_badge === "fire" && <Flame className="w-4 h-4" />}
                            {entry.cosmetic_badge === "diamond" && <Star className="w-4 h-4" />}
                          </span>
                        )}
                      </p>
                      {user?.user_id === entry.user_id && (
                        <p className="text-xs text-red-500">You</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black">
                      {timeframe === "weekly" ? entry.weekly_votes : entry.total_votes}
                    </p>
                    <p className="text-xs text-zinc-500">votes</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Danger Zone Legend */}
        <div className="mt-6 flex items-center justify-center gap-6 text-sm text-zinc-500">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500/20 border-l-2 border-l-yellow-500 rounded"></div>
            <span>Top 3</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 danger-zone rounded"></div>
            <span>Danger Zone (40-50)</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Leaderboard;
