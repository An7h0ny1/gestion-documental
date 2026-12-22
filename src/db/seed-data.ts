import { normalizeSearch } from "@/lib/normalize";

/**
 * Datos estrictamente ficticios para desarrollo, demo y pruebas.
 * Ningún nombre, código, fecha o ubicación corresponde a la institución real.
 */

const FICTITIOUS_PREFIX = "FICTICIO";

function fictitiousName(index: number): string {
  return `${FICTITIOUS_PREFIX} Persona ${String(index).padStart(2, "0")} de Prueba`;
}

export const seedDependencies = [
  {
    name: `${FICTITIOUS_PREFIX} - Dependencia A`,
    code: "FIC-A",
    status: "CURRENT" as const,
    validFrom: "1970-01-01",
    validTo: null,
  },
  {
    name: `${FICTITIOUS_PREFIX} - Dependencia B`,
    code: "FIC-B",
    status: "HISTORICAL" as const,
    validFrom: "1970-01-01",
    validTo: "1990-12-31",
  },
];

export const seedInstrument = {
  name: `${FICTITIOUS_PREFIX} - Instrumento de prueba`,
  instrumentType: "CCD" as const,
  version: `${FICTITIOUS_PREFIX}-1`,
  approvedOn: "1970-01-01",
  validFrom: "1970-01-01",
  validTo: null,
  approvalReference: `${FICTITIOUS_PREFIX} - Acta de prueba`,
};

export const seedInstrumentEntry = {
  code: "FIC-001",
  series: `${FICTITIOUS_PREFIX} - Serie de prueba`,
  subseries: null,
};

export const seedLocations = [
  {
    name: `${FICTITIOUS_PREFIX} - Depósito`,
    locationType: "DEPOSIT" as const,
    parentIndex: null,
    status: "ACTIVE" as const,
  },
  {
    name: `${FICTITIOUS_PREFIX} - Estante`,
    locationType: "SHELF" as const,
    parentIndex: 0,
    status: "ACTIVE" as const,
  },
  {
    name: `${FICTITIOUS_PREFIX} - Caja 01`,
    locationType: "BOX" as const,
    parentIndex: 1,
    status: "INACTIVE" as const,
  },
  {
    name: `${FICTITIOUS_PREFIX} - Caja 02`,
    locationType: "BOX" as const,
    parentIndex: 1,
    status: "ACTIVE" as const,
  },
];

/** 40 personas ficticias; los índices 0 y 1 son homónimos deliberadamente. */
export const seedPeople = Array.from({ length: 40 }, (_, index) => {
  const fullName =
    index === 0 || index === 1
      ? `${FICTITIOUS_PREFIX} Ana María Homónima`
      : fictitiousName(index + 1);

  const verified = index >= 2 && index < 12;
  return {
    fullName,
    nameSearch: normalizeSearch(fullName),
    idType: index < 12 ? "FICTICIO" : null,
    idNumber: index < 12 ? `FIC-ID-${String(index + 1).padStart(4, "0")}` : null,
    identityStatus: (verified
      ? "VERIFIED"
      : index === 0 || index === 1
        ? "AMBIGUOUS"
        : "PENDING") as "PENDING" | "VERIFIED" | "AMBIGUOUS",
    notes: `${FICTITIOUS_PREFIX} - registro de prueba`,
  };
});

export const seedDocumentaryTypes = [
  {
    name: `${FICTITIOUS_PREFIX} - Nómina`,
    description: "Tipo ficticio para pruebas de nóminas históricas",
  },
  {
    name: `${FICTITIOUS_PREFIX} - Planilla`,
    description: "Tipo ficticio para pruebas de planillas",
  },
];

/** 15 unidades ficticias; varias tienen únicamente año de inicio. */
export const seedUnits = Array.from({ length: 15 }, (_, index) => {
  const year = 1970 + index;
  const onlyYear = index % 3 === 0;
  return {
    title: `${FICTITIOUS_PREFIX} - Planilla ${String(index + 1).padStart(2, "0")} de ${year}`,
    titleSearch: normalizeSearch(
      `${FICTITIOUS_PREFIX} - Planilla ${String(index + 1).padStart(2, "0")} de ${year}`,
    ),
    description: `${FICTITIOUS_PREFIX} - descripción de prueba`,
    producingDependencyIndex: index % 2,
    unitKind: (index % 2 === 0 ? "SIMPLE" : "COMPOUND") as
      | "SIMPLE"
      | "COMPOUND",
    startYear: year,
    startMonth: onlyYear ? null : 3,
    startDay: onlyYear ? null : 15,
    endYear: onlyYear ? null : year,
    endMonth: onlyYear ? null : 11,
    endDay: onlyYear ? null : 20,
    medium: "Papel",
    descriptionStatus: (onlyYear ? "PARTIAL" : "VERIFIED") as
      | "PARTIAL"
      | "VERIFIED",
    notes: `${FICTITIOUS_PREFIX} - unidad de prueba`,
  };
});

/** 30 archivos ficticios: los tres primeros son JPG de una misma unidad. */
export const seedFiles = Array.from({ length: 30 }, (_, index) => {
  const isJpgGroup = index < 3;
  const format = isJpgGroup ? "JPG" : "PDF";
  return {
    fileName: `${FICTITIOUS_PREFIX}_archivo_${String(index + 1).padStart(2, "0")}.${format.toLowerCase()}`,
    format,
    mimeType: isJpgGroup ? "image/jpeg" : "application/pdf",
    repository: "LOCAL" as const,
    originalPath: `ficticio/archivo_${String(index + 1).padStart(2, "0")}.${format.toLowerCase()}`,
    externalRef: `FIC-REF-${String(index + 1).padStart(3, "0")}`,
    sizeBytes: 1024 + index * 16,
    sha256: null,
    locationStatus: "LOCATED" as const,
    digitizedOn: "2020-01-15",
  };
});

/** Unidad 1 tiene 3 JPG; el PDF índice 3 se comparte entre las unidades 1 y 2. */
export const seedUnitFileLinks = [
  { unitIndex: 0, fileIndex: 0, sequence: 1, initialPage: 1, finalPage: 1 },
  { unitIndex: 0, fileIndex: 1, sequence: 2, initialPage: 2, finalPage: 2 },
  { unitIndex: 0, fileIndex: 2, sequence: 3, initialPage: 3, finalPage: 3 },
  { unitIndex: 0, fileIndex: 3, sequence: 4, initialPage: null, finalPage: null },
  { unitIndex: 1, fileIndex: 3, sequence: 1, initialPage: null, finalPage: null },
  ...Array.from({ length: 25 }, (_, index) => ({
    unitIndex: (index + 2) % 15,
    fileIndex: index + 4,
    sequence: 1,
    initialPage: 1,
    finalPage: 2,
  })),
];

/** Referencias de personas en documentos, incluyendo sin persona identificada. */
export const seedPersonReferences = [
  {
    unitIndex: 0,
    personIndex: 0,
    fileIndex: 0,
    page: 1,
    folio: "FIC-1",
    nameAsWritten: "Ana María Homónima",
    identificationStatus: "PENDING" as const,
  },
  {
    unitIndex: 1,
    personIndex: 1,
    fileIndex: 3,
    page: 2,
    folio: "FIC-2",
    nameAsWritten: "Ana María Homónima",
    identificationStatus: "MATCHED" as const,
  },
  {
    unitIndex: 2,
    personIndex: 2,
    fileIndex: 4,
    page: 1,
    folio: "FIC-3",
    nameAsWritten: fictitiousName(3),
    identificationStatus: "VERIFIED" as const,
  },
  {
    unitIndex: 3,
    personIndex: null,
    fileIndex: 5,
    page: 3,
    folio: null,
    nameAsWritten: "Nombre sin identificar FICTICIO",
    identificationStatus: "PENDING" as const,
  },
  {
    unitIndex: 4,
    personIndex: null,
    fileIndex: null,
    page: null,
    folio: null,
    nameAsWritten: "Otro nombre sin identificar FICTICIO",
    identificationStatus: "PENDING" as const,
  },
];
