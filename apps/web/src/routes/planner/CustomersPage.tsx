import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CustomersPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Klanten &amp; contracten</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        CRUD voor klanten en contracten volgt in een volgende stap.
      </CardContent>
    </Card>
  );
}
