import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/App";
import { Flame, Trophy, Zap, Crown, ArrowRight, Star, Shield } from "lucide-react";

const Landing = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1759888107509-baed70b46636?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxjb3VwbGUlMjByb21hbnRpYyUyMG5pZ2h0JTIwY2l0eXxlbnwwfHx8fDE3NzA4NTIxNTl8MA&ixlib=rb-4.1.0&q=85')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-background/80 to-background" />
        <div className="absolute inset-0 hero-glow" />

        {/* Nav */}
        <nav className="relative z-10 flex items-center justify-between p-4 md:p-6 max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <Flame className="w-8 h-8 text-red-600" />
            <span className="font-bold text-xl tracking-tight">DATING ARENA</span>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <Link to="/dashboard">
                <Button data-testid="dashboard-btn" className="btn-primary px-6 py-2">
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" data-testid="login-btn" className="text-zinc-400 hover:text-white">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button data-testid="register-btn" className="btn-primary px-6 py-2">
                    Join Arena
                  </Button>
                </Link>
              </>
            )}
          </div>
        </nav>

        {/* Hero Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 py-20 md:py-32 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-600/20 border border-red-600/30 mb-6">
            <Zap className="w-4 h-4 text-red-500" />
            <span className="text-sm text-red-400 font-medium">AI-POWERED COMPETITION</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-6">
            DOMINATE THE<br />
            <span className="text-red-600">DATING GAME</span>
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-8">
            Generate elite dating advice with AI. Compete on the leaderboard. 
            Rise to the top. Become legendary.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to={user ? "/generate" : "/register"}>
              <Button data-testid="get-started-btn" className="btn-primary px-8 py-6 text-lg">
                GET STARTED <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link to="/leaderboard">
              <Button data-testid="view-leaderboard-btn" variant="outline" className="btn-secondary px-8 py-6 text-lg border-zinc-700">
                VIEW LEADERBOARD
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-black text-center mb-4">
            HOW IT <span className="text-red-600">WORKS</span>
          </h2>
          <p className="text-zinc-400 text-center mb-12 max-w-xl mx-auto">
            Compete with others for the best AI-generated dating advice
          </p>
          
          <div className="grid md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="glass-heavy rounded-lg p-8 card-interactive">
              <div className="w-14 h-14 rounded-lg bg-red-600/20 flex items-center justify-center mb-4">
                <Zap className="w-7 h-7 text-red-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">AI GENERATION</h3>
              <p className="text-zinc-400">
                Generate dating advice using cutting-edge AI. Choose from multiple tones including Dark Psychology and Elite Smooth.
              </p>
            </div>
            
            {/* Feature 2 */}
            <div className="glass-heavy rounded-lg p-8 card-interactive">
              <div className="w-14 h-14 rounded-lg bg-yellow-600/20 flex items-center justify-center mb-4">
                <Trophy className="w-7 h-7 text-yellow-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">COMPETE</h3>
              <p className="text-zinc-400">
                Your posts get voted on by the community. Climb the weekly leaderboard and earn your place at the top.
              </p>
            </div>
            
            {/* Feature 3 */}
            <div className="glass-heavy rounded-lg p-8 card-interactive">
              <div className="w-14 h-14 rounded-lg bg-purple-600/20 flex items-center justify-center mb-4">
                <Crown className="w-7 h-7 text-purple-500" />
              </div>
              <h3 className="text-xl font-bold mb-2">DOMINATE</h3>
              <p className="text-zinc-400">
                Boost your posts, unlock premium tones, and customize your profile. Show everyone you're the best.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LooksMax Section */}
      <section className="py-20 px-4 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-600/20 border border-purple-600/30 mb-4">
                <Star className="w-4 h-4 text-purple-500" />
                <span className="text-sm text-purple-400 font-medium">NEW FEATURE</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black mb-4">
                LOOKSMAX <span className="text-red-600">AI</span>
              </h2>
              <p className="text-zinc-400 mb-6">
                Upload your photo and get personalized style advice from AI. Get grooming tips, outfit recommendations, and your attractiveness tier score.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3 text-zinc-300">
                  <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center">
                    <span className="text-green-500 text-sm">✓</span>
                  </div>
                  Facial analysis & improvement tips
                </li>
                <li className="flex items-center gap-3 text-zinc-300">
                  <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center">
                    <span className="text-green-500 text-sm">✓</span>
                  </div>
                  Modern outfit suggestions
                </li>
                <li className="flex items-center gap-3 text-zinc-300">
                  <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center">
                    <span className="text-green-500 text-sm">✓</span>
                  </div>
                  Attractiveness tier rating (1-10)
                </li>
              </ul>
              <Link to={user ? "/generate" : "/register"}>
                <Button data-testid="try-looksmax-btn" className="btn-primary px-6 py-3">
                  TRY LOOKSMAX <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
            <div className="relative">
              <div className="glass-heavy rounded-lg p-6 border border-purple-600/30">
                <div className="aspect-square rounded-lg bg-zinc-800 flex items-center justify-center mb-4">
                  <div className="text-center">
                    <Star className="w-16 h-16 text-purple-500 mx-auto mb-2" />
                    <p className="text-zinc-500">Upload your photo</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-zinc-700 rounded w-full"></div>
                  <div className="h-3 bg-zinc-700 rounded w-3/4"></div>
                  <div className="h-3 bg-zinc-700 rounded w-1/2"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Power-ups Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-black text-center mb-4">
            POWER <span className="text-yellow-500">UPS</span>
          </h2>
          <p className="text-zinc-400 text-center mb-12 max-w-xl mx-auto">
            Gain the competitive edge with strategic power-ups
          </p>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="glass-heavy rounded-lg p-6 border border-red-600/20 card-interactive">
              <div className="text-4xl mb-4">🚀</div>
              <h3 className="text-xl font-bold mb-2">BOOST</h3>
              <p className="text-zinc-400 text-sm">Push your post to the trending feed with visibility multipliers.</p>
            </div>
            
            <div className="glass-heavy rounded-lg p-6 border border-yellow-600/20 card-interactive">
              <div className="text-4xl mb-4">👁</div>
              <h3 className="text-xl font-bold mb-2">SPOTLIGHT</h3>
              <p className="text-zinc-400 text-sm">Pin your post to the top of the feed for maximum exposure.</p>
            </div>
            
            <div className="glass-heavy rounded-lg p-6 border border-blue-600/20 card-interactive">
              <div className="text-4xl mb-4">🛡</div>
              <h3 className="text-xl font-bold mb-2">SHIELD</h3>
              <p className="text-zinc-400 text-sm">Protect your post from downvotes and maintain your score.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-b from-zinc-900/50 to-background">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-black mb-4">
            READY TO <span className="text-red-600">COMPETE?</span>
          </h2>
          <p className="text-zinc-400 mb-8">
            Join thousands of players already dominating the Dating Arena
          </p>
          <Link to={user ? "/dashboard" : "/register"}>
            <Button data-testid="join-arena-btn" className="btn-primary px-10 py-6 text-lg">
              JOIN THE ARENA <Flame className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Flame className="w-6 h-6 text-red-600" />
            <span className="font-bold">DATING ARENA</span>
          </div>
          <p className="text-zinc-500 text-sm">
            © 2024 Dating Arena. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
