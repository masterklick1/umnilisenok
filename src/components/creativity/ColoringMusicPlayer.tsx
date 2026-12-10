import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Pause, Play, Volume2, VolumeX, Music2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const TRACKS = [
  { id: "sunny", title: "Sunny Steps", src: "/audio/coloring/sunny-steps.mp3" },
  { id: "snack", title: "Snack Time", src: "/audio/coloring/snack-time.mp3" },
  { id: "wildflower", title: "Wildflower Road", src: "/audio/coloring/wildflower-road.mp3" },
] as const;

export function ColoringMusicPlayer() {
  const { t } = useLanguage();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.18);
  const [playError, setPlayError] = useState(false);
  const track = TRACKS[trackIndex];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playing) return;
    setPlayError(false);
    void audio.play().catch(() => {
      setPlaying(false);
      setPlayError(true);
    });
  }, [trackIndex, playing]);

  useEffect(() => () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
  }, []);

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    setPlayError(false);
    audio.volume = volume;
    void audio.play().then(() => setPlaying(true)).catch(() => {
      setPlaying(false);
      setPlayError(true);
    });
  };

  const stopPlayback = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlaying(false);
    setPlayError(false);
  };

  return (
    <section className="w-full max-w-xl rounded-2xl border bg-card p-3 shadow-sm" aria-label={t("Фоновая музыка", "Background music")}>
      <audio ref={audioRef} src={track.src} loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
          <Music2 className="mr-2 h-4 w-4" />
          {t("Музыка", "Music")}
          <span className="ml-2 text-xs text-muted-foreground">{playing ? t("Играет", "Playing") : t("Выключена", "Off")}</span>
        </Button>
        {expanded && (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="icon" variant="outline" aria-label={playing ? t("Пауза", "Pause") : t("Воспроизвести", "Play")} onClick={togglePlayback}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={stopPlayback}>
              {t("Стоп", "Stop")}
            </Button>
          </div>
        )}
      </div>
      {expanded && (
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <label className="grid gap-1 text-sm">
            <span>{t("Трек", "Track")}</span>
            <select
              className="h-10 rounded-md border bg-background px-3"
              value={track.id}
              onChange={(event) => {
                const nextIndex = TRACKS.findIndex((item) => item.id === event.target.value);
                if (nextIndex >= 0) setTrackIndex(nextIndex);
              }}
            >
              {TRACKS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            {volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span className="sr-only">{t("Громкость", "Volume")}</span>
            <input
              type="range"
              min="0"
              max="0.5"
              step="0.01"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              aria-label={t("Громкость", "Volume")}
              className="w-28"
            />
          </label>
        </div>
      )}
      {playError && <p role="status" className="mt-2 text-sm text-destructive">{t("Не удалось запустить музыку. Нажми воспроизведение ещё раз.", "Music could not start. Tap play to try again.")}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{t("Музыка хранится в приложении и работает без интернета. По умолчанию выключена.", "Music is bundled with the app and works offline. Off by default.")}</p>
    </section>
  );
}
