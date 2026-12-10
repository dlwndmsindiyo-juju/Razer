// 재생 · 일시정지 아이콘 (public/icons/ui/play.svg · pause.svg · 초록 원 위 검정)
// playing = 지금 재생 중 → 일시정지 아이콘
export function PlaybackIcon({ playing, className }: { playing: boolean; className?: string }) {
    return (
        <img className={className ?? "playback-icon"} src={playing ? "/icons/ui/pause.svg" : "/icons/ui/play.svg"}
            alt="" aria-hidden="true" width={10} height={10} />
    );
}
