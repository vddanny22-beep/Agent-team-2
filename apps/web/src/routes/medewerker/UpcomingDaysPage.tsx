import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function UpcomingDaysPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Komende dagen</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Het read-only overzicht van komende ingeplande dagen volgt in een volgende stap.
      </CardContent>
    </Card>
  );
}
