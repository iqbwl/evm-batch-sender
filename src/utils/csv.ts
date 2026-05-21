import { createReadStream } from "fs";
import { parse } from "csv-parse";
import { isAddress } from "viem";

export interface Recipient {
  address: string;
  amount: string;
}

export async function parseCSV(filePath: string): Promise<Recipient[]> {
  const recipients: Recipient[] = [];

  return new Promise((resolve, reject) => {
    const parser = createReadStream(filePath).pipe(
      parse({
        columns: true,
        skip_empty_lines: true,
        trim: true,
      })
    );

    parser.on("data", (row: Record<string, string>) => {
      const address = row.address?.trim();
      const amount = row.amount?.trim();

      if (!address || !amount) {
        reject(new Error(`Invalid row: missing address or amount`));
        return;
      }

      if (!isAddress(address)) {
        reject(new Error(`Invalid address: ${address}`));
        return;
      }

      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        reject(new Error(`Invalid amount for ${address}: ${amount}`));
        return;
      }

      recipients.push({ address, amount });
    });

    parser.on("end", () => {
      if (recipients.length === 0) {
        reject(new Error("CSV file is empty or has no valid recipients"));
        return;
      }
      resolve(recipients);
    });

    parser.on("error", (err) => {
      reject(new Error(`Failed to parse CSV: ${err.message}`));
    });
  });
}
