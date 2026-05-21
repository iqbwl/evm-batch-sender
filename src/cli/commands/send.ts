import { resolve } from "path";
import { existsSync } from "fs";
import chalk from "chalk";
import ora from "ora";
import { getChainConfig } from "../../chains/config.js";
import { createClients } from "../../core/client.js";
import { sendNativeTokens, type TransactionResult } from "../../core/native-sender.js";
import { sendERC20Tokens } from "../../core/erc20-sender.js";
import { parseCSV } from "../../utils/csv.js";
import { logger } from "../../utils/logger.js";
import { createInterface } from "readline";

interface SendOptions {
  chain: string;
  file: string;
  token?: string;
  dryRun: boolean;
  gasLimit?: string;
  maxRetries: string;
}

async function confirm(message: string): Promise<boolean> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${message} (y/N): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === "y" || answer.toLowerCase() === "yes");
    });
  });
}

export async function sendCommand(options: SendOptions): Promise<void> {
  try {
    // Validate chain
    const chainConfig = getChainConfig(options.chain);
    logger.info(`Chain: ${chalk.bold(chainConfig.name)}`);

    // Validate CSV file
    const csvPath = resolve(process.cwd(), options.file);
    if (!existsSync(csvPath)) {
      throw new Error(`CSV file not found: ${csvPath}`);
    }

    // Parse CSV
    const spinner = ora("Parsing CSV file...").start();
    const recipients = await parseCSV(csvPath);
    spinner.succeed(`Loaded ${recipients.length} recipients from CSV`);

    // Create clients
    const spinnerClient = ora("Connecting to chain...").start();
    const clients = createClients(chainConfig);
    spinnerClient.succeed(`Connected to ${chainConfig.name}`);

    // Confirm before sending (skip in dry-run mode)
    if (!options.dryRun) {
      console.log("");
      logger.warn(
        chalk.yellow(
          `You are about to send REAL transactions on ${chainConfig.name}!`
        )
      );
      const confirmed = await confirm("Do you want to proceed?");
      if (!confirmed) {
        logger.info("Aborted by user.");
        process.exit(0);
      }
    }

    // Execute
    let results: TransactionResult[];

    const sendOptions = {
      dryRun: options.dryRun,
      gasLimit: options.gasLimit ? BigInt(options.gasLimit) : undefined,
      maxRetries: parseInt(options.maxRetries, 10),
    };

    if (options.token) {
      results = await sendERC20Tokens(
        clients,
        recipients,
        options.token,
        sendOptions
      );
    } else {
      results = await sendNativeTokens(clients, recipients, sendOptions);
    }

    // Final summary
    console.log("");
    logger.header("Final Results");
    const successful = results.filter((r) => r.status === "success").length;
    const failed = results.filter((r) => r.status === "failed").length;
    logger.table("Total", `${results.length}`);
    logger.table("Successful", chalk.green(`${successful}`));
    logger.table("Failed", chalk.red(`${failed}`));

    if (failed > 0) {
      console.log("");
      logger.warn("Failed transactions:");
      results
        .filter((r) => r.status === "failed")
        .forEach((r) => {
          logger.error(`  ${r.recipient} → ${r.amount}: ${r.error}`);
        });
    }

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error(errorMsg);
    process.exit(1);
  }
}
