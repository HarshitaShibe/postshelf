// Checks SMTP settings (e.g. a Gmail app password) and sends one test email to yourself.
// Usage:  node scripts/smtp-check.mjs you@gmail.com            (from the web folder)
// The password is typed at a hidden prompt: it is never printed, logged or saved.
import nodemailer from "nodemailer";
import readline from "node:readline";

const user = process.argv[2];
const host = process.argv[3] ?? "smtp.gmail.com";
const port = Number(process.argv[4] ?? 465);
if (!user) {
  console.error("Usage: node scripts/smtp-check.mjs you@gmail.com [host] [port]");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.startsWith(question)) rl.output.write(question);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const raw = await askHidden(`App password for ${user} (hidden): `);
const pass = raw.replace(/\s+/g, "");
console.log(`Password length after removing spaces: ${pass.length} (a Gmail app password is 16)`);

const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass }, connectionTimeout: 15000 });
try {
  await transport.verify();
  console.log("✔ Login OK: the address and app password are correct.");
  await transport.sendMail({ from: { name: "Postshelf", address: user }, to: user, subject: "Postshelf SMTP test", text: "If you can read this, the SMTP settings work." });
  console.log(`✔ Test email sent to ${user}. Check the inbox (and Spam).`);
} catch (err) {
  console.log("✘ Failed.");
  console.log(`  code: ${err.code ?? "-"}   response code: ${err.responseCode ?? "-"}`);
  console.log(`  server said: ${String(err.response ?? err.message).split("\n")[0]}`);
  if (err.responseCode === 535 || err.responseCode === 534)
    console.log("  → Gmail rejected the login: wrong app password, a password from another Google account, or 2-Step Verification is off.");
  process.exitCode = 1;
}
