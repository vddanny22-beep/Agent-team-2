import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function JobsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Jobs</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        CRUD voor losse jobs volgt in een volgende stap.
      </CardContent>
    </Card>
  );
}
