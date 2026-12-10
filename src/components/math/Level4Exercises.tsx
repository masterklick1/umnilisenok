import { SecureMathLevel } from "./SecureMathLevel";
import type { MathExerciseType } from "@/hooks/useSecureMathSession";
export const Level4Exercises = ({ onBack, initialExerciseType }: { onBack: () => void; initialExerciseType?: MathExerciseType }) => <SecureMathLevel initialExerciseType={initialExerciseType} level={4} onBack={onBack} />;
