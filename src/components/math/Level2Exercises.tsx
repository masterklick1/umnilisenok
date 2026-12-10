import { SecureMathLevel } from "./SecureMathLevel";
import type { MathExerciseType } from "@/hooks/useSecureMathSession";
export const Level2Exercises = ({ onBack, initialExerciseType }: { onBack: () => void; initialExerciseType?: MathExerciseType }) => <SecureMathLevel initialExerciseType={initialExerciseType} level={2} onBack={onBack} />;
