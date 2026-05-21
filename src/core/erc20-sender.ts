import {
  parseUnits,
  formatUnits,
  type Address,
  encodeFunctionData,
  erc20Abi,
} from "viem";
import { ClientPair } from "./client.js";
import { Recipient } from "../utils/csv.js";
import { logger } from "../utils/logger.js";
import { TransactionResult, SendOptions } from "./native-sender.js";

export async function sendERC20Tokens(
  clients: ClientPair,
  recipients: Recipient[],
  tokenAddress: string,
  options: SendOptions
): Promise<TransactionResult[]> {
  const { publicClient, walletClient, account } = clients;
  const results: TransactionResult[] = [];
  const token = tokenAddress as Address;

  // Get token info
  const [symbol, decimals, balance] = await Promise.all([
    publicClient.readContract({
      address: token,
      abi: erc20Abi,
      functionName: "symbol",
    }),
    publicClient.readContract({
      address: token,
      abi: erc20Abi,
      functionName: "decimals",
    }),
    publicClient.readContract({
      address: token,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [account.address],
    }),
  ]);

  const totalAmount = recipients.reduce(
    (sum, r) => sum + parseUnits(r.amount, decimals),
    0n
  );

  logger.header("ERC-20 Transaction Summary");
  logger.table("Token", `${symbol} (${tokenAddress})`);
  logger.table("Decimals", `${decimals}`);
  logger.table("Sender", account.address);
  logger.table("Token Balance", `${formatUnits(balance, decimals)} ${symbol}`);
  logger.table("Total to send", `${formatUnits(totalAmount, decimals)} ${symbol}`);
  logger.table("Recipients", `${recipients.length}`);
  logger.table("Mode", options.dryRun ? "DRY RUN (simulation)" : "LIVE");
  console.log("");

  if (balance < totalAmount) {
    throw new Error(
      `Insufficient token balance. Have: ${formatUnits(balance, decimals)} ${symbol}, Need: ${formatUnits(totalAmount, decimals)} ${symbol}`
    );
  }

  // Check allowance is not needed for direct transfers (only for contracts)
  // We're sending directly from the wallet

  if (options.dryRun) {
    logger.info("Dry run mode - estimating gas for each transfer...\n");

    for (const recipient of recipients) {
      try {
        const data = encodeFunctionData({
          abi: erc20Abi,
          functionName: "transfer",
          args: [recipient.address as Address, parseUnits(recipient.amount, decimals)],
        });

        const gasEstimate = await publicClient.estimateGas({
          account: account.address,
          to: token,
          data,
        });

        const gasPrice = await publicClient.getGasPrice();
        const estimatedCost = gasEstimate * gasPrice;

        logger.success(
          `${recipient.address} → ${recipient.amount} ${symbol} (gas: ${gasEstimate}, cost: ~${formatUnits(estimatedCost, 18)} native token)`
        );

        results.push({
          recipient: recipient.address,
          amount: recipient.amount,
          status: "success",
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        logger.error(`${recipient.address} → ${recipient.amount} ${symbol} FAILED: ${errorMsg}`);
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
  logger.info("Sending ERC-20 transfers...\n");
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

        const hash = await walletClient.writeContract({
          account,
          address: token,
          abi: erc20Abi,
          functionName: "transfer",
          args: [recipient.address as Address, parseUnits(recipient.amount, decimals)],
          chain: walletClient.chain,
        });

        // Wait for confirmation
        const receipt = await publicClient.waitForTransactionReceipt({ hash });

        if (receipt.status === "success") {
          logger.success(
            `[${i + 1}/${recipients.length}] ${recipient.address} → ${recipient.amount} ${symbol} | tx: ${hash}`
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
            `[${i + 1}/${recipients.length}] ${recipient.address} → ${recipient.amount} ${symbol} FAILED: ${errorMsg}`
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
