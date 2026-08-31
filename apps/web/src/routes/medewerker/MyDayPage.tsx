import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MyDayPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mijn dag</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        De dagplanning met drag-and-drop-volgorde volgt in een volgende stap.
      </CardContent>
    </Card>
  );
}
