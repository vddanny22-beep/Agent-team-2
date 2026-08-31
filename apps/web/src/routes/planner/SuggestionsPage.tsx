import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SuggestionsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dagplanning genereren</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        De suggestie-flow (genereren → tonen → accepteren/aanpassen → opslaan) volgt in een volgende
        stap.
      </CardContent>
    </Card>
  );
}
