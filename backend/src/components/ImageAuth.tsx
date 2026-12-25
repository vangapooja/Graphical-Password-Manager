import { useState, useRef } from "react";
import { ArrowLeft, Check, RotateCcw, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

interface ImageAuthProps {
  onBack: () => void;
}

interface Point {
  x: number;
  y: number; 
}

// Shared images for all users
const SHARED_IMAGES = [
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1426604966848-d7adac402bff?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=400&h=400&fit=crop",
];

const MASTER_IDENTIFIER = "master_image_auth";

const ImageAuth = ({ onBack }: ImageAuthProps) => {
  const [mode, setMode] = useState<"setup" | "verify">("setup");
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [selectedPoints, setSelectedPoints] = useState<Point[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const imageRef = useRef<HTMLDivElement>(null);

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageRef.current || selectedPoints.length >= 5) return;

    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setSelectedPoints([...selectedPoints, { x, y }]);
  };

  const handleSavePoints = async () => {
    if (selectedImageIndex === null || selectedPoints.length < 3) {
      toast({
        title: "Select points",
        description: "Please select one image and tap 3-5 points on it.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const clickPointsData = {
        selected_image_index: selectedImageIndex,
        points: selectedPoints,
      };

      // Check if master record exists
      const { data: existing } = await supabase
        .from('image_credentials')
        .select('id')
        .eq('user_identifier', MASTER_IDENTIFIER)
        .maybeSingle();

      if (existing) {
        // Update existing
        const { error } = await supabase
          .from('image_credentials')
          .update({
            click_points: JSON.parse(JSON.stringify(clickPointsData)),
            image_urls: SHARED_IMAGES,
          })
          .eq('user_identifier', MASTER_IDENTIFIER);

        if (error) throw error;
      } else {
        // Insert new
        const { error } = await supabase
          .from('image_credentials')
          .insert([{
            user_identifier: MASTER_IDENTIFIER,
            click_points: JSON.parse(JSON.stringify(clickPointsData)),
            image_urls: SHARED_IMAGES,
          }]);

        if (error) throw error;
      }

      toast({
        title: "Points saved!",
        description: "Master image password has been configured.",
      });
      setMode("verify");
      handleReset();
    } catch (error) {
      console.error('Save error:', error);
      toast({
        title: "Save failed",
        description: "An error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (selectedImageIndex === null || selectedPoints.length < 3) {
      toast({
        title: "Select points",
        description: "Please select one image and tap 3-5 points on it.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('image_credentials')
        .select('*')
        .eq('user_identifier', MASTER_IDENTIFIER)
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        toast({
          title: "Not configured",
          description: "Image password not set up yet. Please set up first.",
          variant: "destructive",
        });
        setMode("setup");
        return;
      }

      const storedData = data.click_points as unknown as { selected_image_index: number; points: Point[] };
      
      if (storedData.selected_image_index !== selectedImageIndex) {
        toast({
          title: "Verification failed",
          description: "Incorrect image selected.",
          variant: "destructive",
        });
        return;
      }

      const tolerance = 5;
      const storedPoints = storedData.points;
      
      if (selectedPoints.length !== storedPoints.length) {
        toast({
          title: "Verification failed",
          description: "Incorrect number of points.",
          variant: "destructive",
        });
        return;
      }

      const pointsMatch = selectedPoints.every((point, index) => {
        const stored = storedPoints[index];
        return (
          Math.abs(point.x - stored.x) <= tolerance &&
          Math.abs(point.y - stored.y) <= tolerance
        );
      });

      if (pointsMatch) {
        toast({
          title: "Verification successful!",
          description: "Welcome back!",
        });
      } else {
        toast({
          title: "Verification failed",
          description: "Points do not match. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast({
        title: "Verification failed",
        description: "An error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedPoints([]);
    setSelectedImageIndex(null);
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_hsl(var(--primary)/0.1)_0%,_transparent_50%)]" />
      
      <header className="relative z-10 p-6 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div className="flex gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setMode(mode === "setup" ? "verify" : "setup")}
          >
            <Settings className="w-4 h-4 mr-2" />
            {mode === "setup" ? "Verify" : "Setup"}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-6 pb-12 relative z-10 overflow-y-auto">
        <div className="text-center mb-6 animate-slide-up">
          <h2 className="font-display text-2xl font-bold mb-2">
            {mode === "setup" ? "Setup" : "Verify"} <span className="gradient-text">Password</span>
          </h2>
          <p className="text-muted-foreground text-sm">
            {mode === "setup" 
              ? "Select an image and tap 3-5 points to set your password" 
              : "Select your secret image and tap the correct points"}
          </p>
        </div>

        {/* Image Grid */}
        <div className="grid grid-cols-3 gap-2 mb-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          {SHARED_IMAGES.map((imageUrl, index) => (
            <div
              key={index}
              className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                selectedImageIndex === index
                  ? "border-primary ring-2 ring-primary/50"
                  : "border-border hover:border-primary/50"
              }`}
              onClick={() => {
                setSelectedImageIndex(index);
                setSelectedPoints([]);
              }}
            >
              <img
                src={imageUrl}
                alt={`Image ${index + 1}`}
                className="w-full h-full object-cover"
              />
              {selectedImageIndex === index && (
                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                  <Check className="w-6 h-6 text-primary" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Selected Image for Point Selection */}
        {selectedImageIndex !== null && (
          <div className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <p className="text-center text-sm text-muted-foreground mb-2">
              Tap 3-5 points on your selected image
            </p>
            <div
              ref={imageRef}
              onClick={handleImageClick}
              className="relative w-64 h-64 rounded-2xl overflow-hidden cursor-crosshair border-2 border-primary"
            >
              <img
                src={SHARED_IMAGES[selectedImageIndex]}
                alt="Selected image"
                className="w-full h-full object-cover pointer-events-none"
              />
              {selectedPoints.map((point, index) => (
                <div
                  key={index}
                  className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary border-2 border-primary-foreground flex items-center justify-center text-xs font-bold text-primary-foreground shadow-lg animate-scale-in"
                  style={{ left: `${point.x}%`, top: `${point.y}%` }}
                >
                  {index + 1}
                </div>
              ))}
            </div>
            <p className="text-muted-foreground text-xs mt-2 text-center">
              {selectedPoints.length}/5 points selected
            </p>
          </div>
        )}

        {/* Point Indicator */}
        <div className="flex gap-2 my-4 animate-fade-in">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                selectedPoints[i - 1]
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/50 text-muted-foreground"
              }`}
            >
              {i}
            </div>
          ))}
        </div>

        <Button
          variant="hero"
          size="lg"
          className="mt-4"
          onClick={mode === "setup" ? handleSavePoints : handleVerify}
          disabled={isLoading || selectedPoints.length < 3 || selectedImageIndex === null}
        >
          <Check className="w-4 h-4 mr-2" />
          {mode === "setup" ? "Save Points" : "Verify"}
        </Button>
      </main>
    </div>
  );
};

export default ImageAuth;
