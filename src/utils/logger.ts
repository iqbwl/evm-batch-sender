import chalk from "chalk";

export const logger = {
  info: (msg: string) => console.log(chalk.blue("ℹ"), msg),
  success: (msg: string) => console.log(chalk.green("✓"), msg),
  warn: (msg: string) => console.log(chalk.yellow("⚠"), msg),
  error: (msg: string) => console.log(chalk.red("✗"), msg),
  divider: () => console.log(chalk.gray("─".repeat(50))),
  header: (msg: string) => {
    console.log("");
    console.log(chalk.bold.cyan(msg));
    console.log(chalk.gray("─".repeat(50)));
  },
  table: (label: string, value: string) => {
    console.log(`  ${chalk.gray(label + ":")} ${value}`);
  },
};
