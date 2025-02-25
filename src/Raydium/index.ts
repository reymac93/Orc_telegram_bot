import RaydiumSwap from '#root/Raydium/RaydiumSwap.js';
import { Transaction, VersionedTransaction } from '@solana/web3.js';
import 'dotenv/config';
import { swapConfig } from '#root/Raydium/swapConfig.js'; // Import the configuration
import { config } from "#root/config.js";

/**
 * Performs a token swap on the Raydium protocol.
 * Depending on the configuration, it can execute the swap or simulate it.
 */
export const swap = async (privateKey: string, tokenAddress: string, direction: "in" | "out") => {
  /**
   * The RaydiumSwap instance for handling swaps.
   */
  let tokenAAddress, tokenBAddress;

  if (direction == 'in') {
    tokenAAddress = swapConfig.tokenAAddress;
    tokenBAddress = tokenAddress;
  } else {
    tokenAAddress = tokenAddress;
    tokenBAddress = swapConfig.tokenAAddress;
  }
  const raydiumSwap = new RaydiumSwap(config.RPC_URL, privateKey);
  console.log(`Raydium swap initialized`);
  console.log(`Swapping ${swapConfig.tokenAAmount} of ${tokenAAddress} for ${tokenBAddress}...`)

  /**
   * Load pool keys from the Raydium API to enable finding pool information.
   */
  await raydiumSwap.loadPoolKeys(swapConfig.liquidityFile);
  console.log(`Loaded pool keys`);

  /**
   * Find pool information for the given token pair.
   */
  const poolInfo = raydiumSwap.findPoolInfoForTokens(tokenAAddress, tokenBAddress);
  console.log('Found pool info');
  if (!poolInfo) {
    return { status: false, message: "Pool Id not found. This token can't swap" };
  }

  /**
   * Prepare the swap transaction with the given parameters.
   */
  let tx;
  try {
    tx = await raydiumSwap.getSwapTransaction(
      tokenBAddress,
      tokenAAddress,
      swapConfig.tokenAAmount,
      poolInfo,
      swapConfig.maxLamports,
      swapConfig.useVersionedTransaction,
      direction
    );
  } catch (error) {
    return { status: false, message: 'Transaction failed. Please try again.' };
  }


  /**
   * Depending on the configuration, execute or simulate the swap.
   */
  if (swapConfig.executeSwap) {
    /**
     * Send the transaction to the network and log the transaction ID.
     */

    try {
      const txid = swapConfig.useVersionedTransaction
        ? await raydiumSwap.sendVersionedTransaction(tx as VersionedTransaction, swapConfig.maxRetries)
        : await raydiumSwap.sendLegacyTransaction(tx as Transaction, swapConfig.maxRetries);
      console.log(`https://solscan.io/tx/${txid}`);
      return { status: true, message: txid };
    } catch (error) {
      return { status: false, message: 'Transaction failed' };
    }




  } else {
    /**
     * Simulate the transaction and log the result.
     */
    const simRes = swapConfig.useVersionedTransaction
      ? await raydiumSwap.simulateVersionedTransaction(tx as VersionedTransaction)
      : await raydiumSwap.simulateLegacyTransaction(tx as Transaction);

    console.log(simRes);
    return { status: false, message: 'Transaction failed' };
  }
};

//swap();
