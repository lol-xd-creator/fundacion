-- CreateTable
CREATE TABLE "SessionParticipant" (
    "sessionId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("sessionId", "clientId"),
    CONSTRAINT "SessionParticipant_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TherapySession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SessionParticipant_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CopyData: cada paciente de una sesión pasa a ser su participante (antes de borrar clientId)
INSERT INTO "SessionParticipant" ("sessionId", "clientId") SELECT "id", "clientId" FROM "TherapySession";

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TherapySession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "therapyId" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    CONSTRAINT "TherapySession_therapyId_fkey" FOREIGN KEY ("therapyId") REFERENCES "Therapy" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TherapySession_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "Professional" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_TherapySession" ("active", "createdAt", "id", "professionalId", "therapyId", "updatedAt", "version") SELECT "active", "createdAt", "id", "professionalId", "therapyId", "updatedAt", "version" FROM "TherapySession";
DROP TABLE "TherapySession";
ALTER TABLE "new_TherapySession" RENAME TO "TherapySession";
CREATE INDEX "TherapySession_therapyId_idx" ON "TherapySession"("therapyId");
CREATE INDEX "TherapySession_professionalId_idx" ON "TherapySession"("professionalId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "SessionParticipant_clientId_idx" ON "SessionParticipant"("clientId");

