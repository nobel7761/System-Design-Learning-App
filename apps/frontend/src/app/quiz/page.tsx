import { QuizHomeScreen } from "@/components/quiz/QuizHomeScreen";
import { RequireAuth } from "@/components/layout/RequireAuth";

export default function QuizPage() {
  return (
    <RequireAuth>
      <QuizHomeScreen />
    </RequireAuth>
  );
}
