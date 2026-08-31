import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function EmployeesPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Medewerkers &amp; postcodegebieden</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        CRUD voor medewerkers en postcodegebied-toewijzingen volgt in een volgende stap.
      </CardContent>
    </Card>
  );
}
