import type { FastifyReply } from "fastify";
import type { ZodType } from "zod";

/** Klasse-check op Prisma-foutcodes zonder harde afhankelijkheid op @prisma/client se error class. */
interface PrismaKnownError {
  code: string;
  meta?: Record<string, unknown>;
}

function isPrismaError(err: unknown): err is PrismaKnownError {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string"
  );
}

export function parseBody<T>(schema: ZodType<T>, body: unknown, reply: FastifyReply): T | null {
  const result = schema.safeParse(body);
  if (!result.success) {
    reply.code(400).send({ error: "Validatiefout", details: result.error.issues });
    return null;
  }
  return result.data;
}

export function parseQuery<T>(schema: ZodType<T>, query: unknown, reply: FastifyReply): T | null {
  const result = schema.safeParse(query);
  if (!result.success) {
    reply.code(400).send({ error: "Ongeldige query-parameters", details: result.error.issues });
    return null;
  }
  return result.data;
}

/** Vertaalt bekende Prisma-foutcodes naar nette HTTP-responses; logt en geeft 500 voor de rest. */
export function handleDbError(err: unknown, reply: FastifyReply): void {
  if (isPrismaError(err)) {
    if (err.code === "P2025") {
      reply.code(404).send({ error: "Niet gevonden" });
      return;
    }
    if (err.code === "P2002") {
      reply
        .code(409)
        .send({ error: "Conflict: waarde bestaat al (unieke constraint)", meta: err.meta });
      return;
    }
    if (err.code === "P2003") {
      reply.code(409).send({
        error: "Conflict: gekoppelde gegevens ontbreken of zijn in gebruik",
        meta: err.meta,
      });
      return;
    }
  }
  reply.log.error(err, "Onverwachte databasefout");
  reply.code(500).send({ error: "Interne serverfout" });
}
