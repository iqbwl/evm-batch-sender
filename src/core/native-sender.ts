import { parseEther, formatEther, type Address } from "viem";
import { ClientPair } from "./client.js";
import { Recipient } from "../utils/csv.js";
import { logger } from "../utils/logger.js";

export interface TransactionResult {
  recipient: string;
  amount: string;
  hash?: string;
  status: "success" | "failed";
  error?: string;
}

export interface SendOptions {
  dryRun: boolean;
  gasLimit?: bigint;
  maxRetries?: number;
}

export async function sendNativeTokens(
  clients: ClientPair,
  recipients: Recipient[],
  options: SendOptions
): Promise<TransactionResult[]> {
  const { publicClient, walletClient, account } = clients;
  const results: TransactionResult[] = [];

  // Check sender balance
  const balance = await publicClient.getBalance({
    address: account.address,
  });

  const totalAmount = recipients.reduce(
    (sum, r) => sum + parseEther(r.amount),
    0n
  );

  logger.header("Transaction Summary");
  logger.table("Sender", account.address);
  logger.table("Balance", `${formatEther(balance)} native token`);
  logger.table("Total to send", `${formatEther(totalAmount)} native token`);
  logger.table("Recipients", `${recipients.length}`);
  logger.table("Mode", options.dryRun ? "DRY RUN (simulation)" : "LIVE");
  console.log("");

  if (balance < totalAmount) {
    throw new Error(
      `Insufficient balance. Have: ${formatEther(balance)}, Need: ${formatEther(totalAmount)}`
    );
  }

  if (options.dryRun) {
    logger.info("Dry run mode - estimating gas for each transaction...\n");

    for (const recipient of recipients) {
      try {
        const gasEstimate = await publicClient.estimateGas({
          account: account.address,
          to: recipient.address as Address,
          value: parseEther(recipient.amount),
        });

        const gasPrice = await publicClient.getGasPrice();
        const estimatedCost = gasEstimate * gasPrice;

        logger.success(
          `${recipient.address} → ${recipient.amount} (gas: ${gasEstimate}, cost: ~${formatEther(estimatedCost)} native token)`
        );

        results.push({
          recipient: recipient.address,
          amount: recipient.amount,
          status: "success",
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        logger.error(`${recipient.address} → ${recipient.amount} FAILED: ${errorMsg}`);
        results.push({
          recipient: recipient.address,
          amount: recipient.amount,
          status: "failed",
          error: errorMsg,
        });
      }
    }

    logger.header("Dry Run Complete");
    const successful = results.filter((r) => r.status === "success").length;
    const failed = results.filter((r) => r.status === "failed").length;
    logger.table("Would succeed", `${successful}`);
    logger.table("Would fail", `${failed}`);

    return results;
  }

  // Live mode
  logger.info("Sending transactions...\n");
  const maxRetries = options.maxRetries ?? 2;

  for (let i = 0; i < recipients.length; i++) {
    const recipient = recipients[i];
    let attempt = 0;
    let success = false;

    while (attempt <= maxRetries && !success) {
      try {
        if (attempt > 0) {
          logger.warn(`Retry ${attempt}/${maxRetries} for ${recipient.address}`);
        }

        const hash = await walletClient.sendTransaction({
          account,
          to: recipient.address as Address,
          value: parseEther(recipient.amount),
          chain: walletClient.chain,
        });

        // Wait for confirmation
        const receipt = await publicClient.waitForTransactionReceipt({ hash });

        if (receipt.status === "success") {
          logger.success(
            `[${i + 1}/${recipients.length}] ${recipient.address} → ${recipient.amount} | tx: ${hash}`
          );
          results.push({
            recipient: recipient.address,
            amount: recipient.amount,
            hash,
            status: "success",
          });
          success = true;
        } else {
          throw new Error("Transaction reverted");
        }
      } catch (err) {
        attempt++;
        const errorMsg = err instanceof Error ? err.message : String(err);

        if (attempt > maxRetries) {
          logger.error(
            `[${i + 1}/${recipients.length}] ${recipient.address} → ${recipient.amount} FAILED: ${errorMsg}`
          );
          results.push({
            recipient: recipient.address,
            amount: recipient.amount,
            status: "failed",
            error: errorMsg,
          });
        }
      }
    }
  }

  return results;
}
