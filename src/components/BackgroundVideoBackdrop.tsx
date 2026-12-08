interface BackgroundVideoBackdropProps {
  videoUrl: string | null;
}

export function BackgroundVideoBackdrop({ videoUrl }: BackgroundVideoBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
    >
      {videoUrl ? (
        <video
          key={videoUrl}
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className="w-full h-full"
          style={{
            background:
              'radial-gradient(ellipse 85% 65% at 50% 25%, rgba(25, 42, 82, 0.65), rgba(8, 15, 32, 0.98) 74%)',
          }}
        />
      )}
      {/* Balanced midnight navy overlay so the video shows clearly while text remains crisp */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080F20]/60 via-[#080F20]/48 to-[#080F20]/82" />
    </div>
  );
}
