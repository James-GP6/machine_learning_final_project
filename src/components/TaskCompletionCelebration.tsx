import React, { useEffect, useMemo } from "react";
import { Check, Sparkles, Trophy } from "lucide-react";

export type TaskCompletionDifficulty = 1 | 2 | 3 | 4 | 5;

export interface TaskCompletionCelebrationProps {
  taskTitle: string;
  difficulty: TaskCompletionDifficulty;
  onFinish: () => void;
}

function getTier(difficulty: TaskCompletionDifficulty): "easy" | "medium" | "hard" {
  if (difficulty <= 2) return "easy";
  if (difficulty === 3) return "medium";
  return "hard";
}

export const TaskCompletionCelebration: React.FC<TaskCompletionCelebrationProps> = ({
  taskTitle,
  difficulty,
  onFinish,
}) => {
  const tier = getTier(difficulty);
  const duration = tier === "easy" ? 2800 : tier === "medium" ? 3200 : 3800;

  const particles = useMemo(() => {
    const count = tier === "medium" ? 24 : tier === "hard" ? 56 : 0;
    return Array.from({ length: count }, (_, index) => {
      const wave = tier === "hard" ? index % 3 : 0;
      return {
        id: index,
        left: `${8 + ((index * 37) % 84)}%`,
        delay: `${wave * 0.35 + (index % 7) * 0.025}s`,
        tx: `${-280 + ((index * 83) % 560)}px`,
        ty: `${-60 + ((index * 47) % 420)}px`,
        rotate: `${180 + ((index * 67) % 540)}deg`,
        color: ["#2563EB", "#F59E0B", "#10B981", "#EC4899", "#8B5CF6"][index % 5],
      };
    });
  }, [tier]);

  useEffect(() => {
    const timer = window.setTimeout(onFinish, duration);
    return () => window.clearTimeout(timer);
  }, [duration, onFinish]);

  return (
    <div
      className={`task-celebration task-celebration--${tier}`}
      aria-live="polite"
      role="status"
    >
      {particles.map((particle) => (
        <span
          key={particle.id}
          className="task-celebration__particle"
          style={
            {
              left: particle.left,
              animationDelay: particle.delay,
              "--particle-tx": particle.tx,
              "--particle-ty": particle.ty,
              "--particle-rotate": particle.rotate,
              "--particle-color": particle.color,
            } as React.CSSProperties
          }
        />
      ))}

      {tier === "hard" && (
        <>
          <span className="task-celebration__glow task-celebration__glow--one" />
          <span className="task-celebration__glow task-celebration__glow--two" />
        </>
      )}

      <div className="task-celebration__card">
        <div className="task-celebration__icon">
          {tier === "hard" ? (
            <Trophy className="task-celebration__icon-svg" />
          ) : tier === "medium" ? (
            <Sparkles className="task-celebration__icon-svg" />
          ) : (
            <Check className="task-celebration__icon-svg" />
          )}
        </div>
        <div className="min-w-0">
          <div className="task-celebration__title">恭喜完成任務！</div>
          <div className="task-celebration__task">{taskTitle}</div>
        </div>
      </div>
    </div>
  );
};
