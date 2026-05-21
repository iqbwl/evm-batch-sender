#!/usr/bin/env node

import { Command } from "commander";
import { config } from "dotenv";
import { resolve } from "path";
import { sendCommand } from "./commands/send.js";

// Load .env from project root
config({ path: resolve(process.cwd(), ".env") });

const program = new Command();

program
  .name("evm-batch-sender")
  .description(
    "Simple yet powerful tool to send multiple transactions in batch on EVM-compatible chains"
  )
  .version("1.0.0");

program
  .command("send")
  .description("Send native tokens or ERC-20 tokens in batch")
  .requiredOption("-c, --chain <chain>", "Target chain (ethereum, bsc, polygon, arbitrum, base)")
  .requiredOption("-f, --file <path>", "Path to CSV file with recipients")
  .option("-t, --token <address>", "ERC-20 token contract address (omit for native token)")
  .option("-d, --dry-run", "Simulate transactions without sending", false)
  .option("--gas-limit <limit>", "Custom gas limit")
  .option("--max-retries <retries>", "Max retries for failed transactions", "2")
  .action(sendCommand);

program
  .command("chains")
  .description("List supported chains")
  .action(async () => {
    const { chainsCommand } = await import("./commands/chains.js");
    chainsCommand();
  });

program.parse();
