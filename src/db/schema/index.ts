/**
 * Registro central de esquemas de Drizzle: 17 tablas del dominio + 3 de Better Auth.
 * Las validaciones Zod y los servicios de negocio viven en src/modules/.
 */
export * from "./auth";
export * from "./classification";
export * from "./digital_file";
export * from "./documentary_unit";
export * from "./person";
export * from "./security";
