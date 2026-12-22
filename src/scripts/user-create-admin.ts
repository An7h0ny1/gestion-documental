import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { closeDb } from "@/db/client";
import { createUser } from "@/modules/users/service";
import { createUserSchema } from "@/modules/users/validation";

async function readHidden(prompt: string): Promise<string> {
  output.write(prompt);
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    const rl = createInterface({ input, output });
    try {
      const value = await rl.question("");
      output.write("\n");
      return value;
    } finally {
      rl.close();
    }
  }

  return new Promise<string>((resolve, reject) => {
    let value = "";
    input.setRawMode(true);
    input.resume();
    const onData = (chunk: Buffer) => {
      const char = chunk.toString("utf8");
      if (char === "\r" || char === "\n") {
        cleanup();
        output.write("\n");
        resolve(value);
        return;
      }
      if (char === "\u0003") {
        cleanup();
        output.write("\n");
        reject(new Error("Operación cancelada."));
        return;
      }
      if (char === "\u007f" || char === "\b") {
        if (value.length > 0) {
          value = value.slice(0, -1);
          output.write("\b \b");
        }
        return;
      }
      if (char >= " ") {
        value += char;
        output.write("*");
      }
    };
    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
    };
    input.on("data", onData);
  });
}

async function main(): Promise<void> {
  const rl = createInterface({ input, output });
  let name = "";
  let email = "";
  let username = "";
  try {
    name = (await rl.question("Nombre completo: ")).trim();
    email = (await rl.question("Correo electrónico: ")).trim();
    username = (await rl.question("Usuario (opcional): ")).trim();
  } finally {
    rl.close();
  }

  const password = await readHidden("Contraseña (mínimo 12 caracteres): ");
  const passwordConfirm = await readHidden("Confirmar contraseña: ");

  const parsed = createUserSchema.safeParse({
    name,
    email,
    username,
    password,
    passwordConfirm,
    roles: ["Admin"],
  });

  if (!parsed.success) {
    throw new Error(
      parsed.error.issues.map((issue) => issue.message).join(" "),
    );
  }

  const created = await createUser(parsed.data);
  output.write(
    `Administrador creado: ${created.name} (${created.email}).\n`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(
      "user:create-admin falló:",
      error instanceof Error ? error.message : "Error desconocido",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
