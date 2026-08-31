import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PlanboardPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Planbord</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Dag-/weekweergave per medewerker volgt in een volgende stap.
      </CardContent>
    </Card>
  );
}
