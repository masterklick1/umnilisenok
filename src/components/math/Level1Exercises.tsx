import { SecureMathLevel } from "./SecureMathLevel";
import type { MathExerciseType } from "@/hooks/useSecureMathSession";
export const Level1Exercises = ({ onBack, initialExerciseType }: { onBack: () => void; initialExerciseType?: MathExerciseType }) => <SecureMathLevel initialExerciseType={initialExerciseType} level={1} onBack={onBack} />;
