import { Connection, PublicKey, Keypair, Transaction, VersionedTransaction, TransactionMessage, LAMPORTS_PER_SOL } from '@solana/web3.js'
// import {
//   Liquidity,
//   LiquidityPoolKeys,
//   jsonInfo2PoolKeys,
//   LiquidityPoolJsonInfo,
//   TokenAccount,
//   Token,
//   TokenAmount,
//   TOKEN_PROGRAM_ID,
//   Percent,
//   SPL_ACCOUNT_LAYOUT,
// } from '@raydium-io/raydium-sdk'

import { getAssociatedTokenAddress } from '@solana/spl-token'
import Raydium from '@raydium-io/raydium-sdk'
import { Wallet } from '@coral-xyz/anchor'
import bs58 from 'bs58'
import * as Orca from "#root/Orca/index.js"
/**
 * Class representing a Raydium Swap operation.
 */
class RaydiumSwap {
  allPoolKeysJson: Raydium.LiquidityPoolJsonInfo[] = []
  connection: Connection
  wallet: Wallet

  /**
 * Create a RaydiumSwap instance.
 * @param {string} RPC_URL - The RPC URL for connecting to the Solana blockchain.
 * @param {string} WALLET_PRIVATE_KEY - The private key of the wallet in base58 format.
 */
  constructor(RPC_URL: string, WALLET_PRIVATE_KEY: string) {
    this.connection = new Connection(RPC_URL
      , { commitment: 'confirmed' })
    this.wallet = new Wallet(Keypair.fromSecretKey(Uint8Array.from(bs58.decode(WALLET_PRIVATE_KEY))))
  }

  /**
  * Loads all the pool keys available from a JSON configuration file.
  * @async
  * @returns {Promise<void>}
  */
  async loadPoolKeys(liquidityFile: string) {
    const liquidityJsonResp = await fetch(liquidityFile);
    if (!liquidityJsonResp.ok) return
    const liquidityJson = (await liquidityJsonResp.json()) as { official: any; unOfficial: any }
    const allPoolKeysJson = [...(liquidityJson?.official ?? []), ...(liquidityJson?.unOfficial ?? [])]

    this.allPoolKeysJson = allPoolKeysJson
  }

  /**
 * Finds pool information for the given token pair.
 * @param {string} mintA - The mint address of the first token.
 * @param {string} mintB - The mint address of the second token.
 * @returns {LiquidityPoolKeys | null} The liquidity pool keys if found, otherwise null.
 */
  findPoolInfoForTokens(mintA: string, mintB: string) {
    const poolData = this.allPoolKeysJson.find(
      (i) => (i.baseMint === mintA && i.quoteMint === mintB) || (i.baseMint === mintB && i.quoteMint === mintA)
    )

    if (!poolData) return null

    return Raydium.jsonInfo2PoolKeys(poolData) as Raydium.LiquidityPoolKeys
  }

  /**
 * Retrieves token accounts owned by the wallet.
 * @async
 * @returns {Promise<TokenAccount[]>} An array of token accounts.
 */
  async getOwnerTokenAccounts() {
    const walletTokenAccount = await this.connection.getTokenAccountsByOwner(this.wallet.publicKey, {
      programId: Raydium.TOKEN_PROGRAM_ID,
    })

    return walletTokenAccount.value.map((i) => ({
      pubkey: i.pubkey,
      programId: i.account.owner,
      accountInfo: Raydium.SPL_ACCOUNT_LAYOUT.decode(i.account.data),
    }))
  }

  /**
 * Builds a swap transaction.
 * @async
 * @param {string} toToken - The mint address of the token to receive.
 * @param {number} amount - The amount of the token to swap.
 * @param {LiquidityPoolKeys} poolKeys - The liquidity pool keys.
 * @param {number} [maxLamports=100000] - The maximum lamports to use for transaction fees.
 * @param {boolean} [useVersionedTransaction=true] - Whether to use a versioned transaction.
 * @param {'in' | 'out'} [fixedSide='in'] - The fixed side of the swap ('in' or 'out').
 * @returns {Promise<Transaction | VersionedTransaction>} The constructed swap transaction.
 */
  async getSwapTransaction(
    toToken: string,
    fromToken: string,
    amount: number,
    poolKeys: Raydium.LiquidityPoolKeys,
    maxLamports: number = 100000,
    useVersionedTransaction = true,
    fixedSide: 'in' | 'out' = 'in'
  ): Promise<Transaction | VersionedTransaction> {
    const directionIn = poolKeys.quoteMint.toString() == toToken

    if (fixedSide == 'in') {
      const solBalance = await Orca.getBalance(this.wallet);
      console.log('solBalance', solBalance);
      amount = solBalance * 0.9;
    } else {
      const tokenBalance = await Orca.getWalletBalance(this.wallet, fromToken);
      console.log('tokenBalance', tokenBalance);
      amount = tokenBalance as number;
    }
    console.log('amount', amount);
    const { minAmountOut, amountIn } = await this.calcAmountOut(poolKeys, amount, directionIn)
    console.log({ minAmountOut, amountIn });
    const userTokenAccounts = await this.getOwnerTokenAccounts()
    console.log(userTokenAccounts);
    const swapTransaction = await Raydium.Liquidity.makeSwapInstructionSimple({
      connection: this.connection,
      makeTxVersion: useVersionedTransaction ? 0 : 1,
      poolKeys: {
        ...poolKeys,
      },
      userKeys: {
        tokenAccounts: userTokenAccounts,
        owner: this.wallet.publicKey,
      },
      amountIn: amountIn,
      amountOut: minAmountOut,
      fixedSide: fixedSide,
      config: {
        bypassAssociatedCheck: false,
      },
      computeBudgetConfig: {
        microLamports: maxLamports,
      },
    })

    const recentBlockhashForSwap = await this.connection.getLatestBlockhash()
    const instructions = swapTransaction.innerTransactions[0].instructions.filter(Boolean)

    if (useVersionedTransaction) {
      const versionedTransaction = new VersionedTransaction(
        new TransactionMessage({
          payerKey: this.wallet.publicKey,
          recentBlockhash: recentBlockhashForSwap.blockhash,
          instructions: instructions,
        }).compileToV0Message()
      )

      versionedTransaction.sign([this.wallet.payer])

      return versionedTransaction
    }

    const legacyTransaction = new Transaction({
      blockhash: recentBlockhashForSwap.blockhash,
      lastValidBlockHeight: recentBlockhashForSwap.lastValidBlockHeight,
      feePayer: this.wallet.publicKey,
    })

    legacyTransaction.add(...instructions)

    return legacyTransaction
  }

  /**
 * Sends a legacy transaction.
 * @async
 * @param {Transaction} tx - The transaction to send.
 * @returns {Promise<string>} The transaction ID.
 */
  async sendLegacyTransaction(tx: Transaction, maxRetries?: number) {
    const txid = await this.connection.sendTransaction(tx, [this.wallet.payer], {
      skipPreflight: true,
      maxRetries: maxRetries,
    })

    return txid
  }

  /**
 * Sends a versioned transaction.
 * @async
 * @param {VersionedTransaction} tx - The versioned transaction to send.
 * @returns {Promise<string>} The transaction ID.
 */
  async sendVersionedTransaction(tx: VersionedTransaction, maxRetries?: number) {
    const txid = await this.connection.sendTransaction(tx, {
      skipPreflight: true,
      maxRetries: maxRetries,
    })

    return txid
  }

  /**
    * Simulates a versioned transaction.
    * @async
    * @param {VersionedTransaction} tx - The versioned transaction to simulate.
    * @returns {Promise<any>} The simulation result.
    */
  async simulateLegacyTransaction(tx: Transaction) {
    const txid = await this.connection.simulateTransaction(tx, [this.wallet.payer])

    return txid
  }

  /**
 * Simulates a versioned transaction.
 * @async
 * @param {VersionedTransaction} tx - The versioned transaction to simulate.
 * @returns {Promise<any>} The simulation result.
 */
  async simulateVersionedTransaction(tx: VersionedTransaction) {
    const txid = await this.connection.simulateTransaction(tx)

    return txid
  }

  /**
 * Gets a token account by owner and mint address.
 * @param {PublicKey} mint - The mint address of the token.
 * @returns {TokenAccount} The token account.
 */
  getTokenAccountByOwnerAndMint(mint: PublicKey) {
    return {
      programId: Raydium.TOKEN_PROGRAM_ID,
      pubkey: PublicKey.default,
      accountInfo: {
        mint: mint,
        amount: 0,
      },
    } as unknown as Raydium.TokenAccount
  }

  /**
 * Calculates the amount out for a swap.
 * @async
 * @param {LiquidityPoolKeys} poolKeys - The liquidity pool keys.
 * @param {number} rawAmountIn - The raw amount of the input token.
 * @param {boolean} swapInDirection - The direction of the swap (true for in, false for out).
 * @returns {Promise<Object>} The swap calculation result.
 */
  async calcAmountOut(poolKeys: Raydium.LiquidityPoolKeys, rawAmountIn: number, swapInDirection: boolean) {
    const poolInfo = await Raydium.Liquidity.fetchInfo({ connection: this.connection, poolKeys })
    let currencyInMint = poolKeys.baseMint
    let currencyInDecimals = poolInfo.baseDecimals
    let currencyOutMint = poolKeys.quoteMint
    let currencyOutDecimals = poolInfo.quoteDecimals

    if (!swapInDirection) {
      currencyInMint = poolKeys.quoteMint
      currencyInDecimals = poolInfo.quoteDecimals
      currencyOutMint = poolKeys.baseMint
      currencyOutDecimals = poolInfo.baseDecimals
    }

    const currencyIn = new Raydium.Token(Raydium.TOKEN_PROGRAM_ID, currencyInMint, currencyInDecimals)
    const amountIn = new Raydium.TokenAmount(currencyIn, rawAmountIn, false)
    const currencyOut = new Raydium.Token(Raydium.TOKEN_PROGRAM_ID, currencyOutMint, currencyOutDecimals)
    const slippage = new Raydium.Percent(5, 100) // 5% slippage

    const { amountOut, minAmountOut, currentPrice, executionPrice, priceImpact, fee } = Raydium.Liquidity.computeAmountOut({
      poolKeys,
      poolInfo,
      amountIn,
      currencyOut,
      slippage,
    })

    return {
      amountIn,
      amountOut,
      minAmountOut,
      currentPrice,
      executionPrice,
      priceImpact,
      fee,
    }
  }

  async getWalletBalance(poolKeys: Raydium.LiquidityPoolKeys, swapInDirection: boolean) {
    const poolInfo = await Raydium.Liquidity.fetchInfo({ connection: this.connection, poolKeys })

    let currencyInMint = poolKeys.baseMint
    let currencyInDecimals = poolInfo.baseDecimals
    let currencyOutMint = poolKeys.quoteMint
    let currencyOutDecimals = poolInfo.quoteDecimals

    if (!swapInDirection) {
      currencyInMint = poolKeys.quoteMint
      currencyInDecimals = poolInfo.quoteDecimals
      currencyOutMint = poolKeys.baseMint
      currencyOutDecimals = poolInfo.baseDecimals
    }
    console.log('currencyInMint', currencyInMint);
    const associatedBaseTokenAddress = await this.getAssociatedTokenAddress(currencyInMint, this.wallet.publicKey);

    let balance = await this.connection.getTokenAccountBalance(associatedBaseTokenAddress);

    return balance;
  }

  async getBalance() {
    try {
      const balance = await this.connection.getBalance(this.wallet.publicKey);
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error("Error:", error);
      return 0;
    }
  };

  async getAssociatedTokenAddress(
    mint: PublicKey,
    owner: PublicKey,
    allowOwnerOffCurve = false,
    programId = Raydium.TOKEN_PROGRAM_ID,
    associatedTokenProgramId = Raydium.ASSOCIATED_TOKEN_PROGRAM_ID
  ): Promise<PublicKey> {
    const [address] = await PublicKey.findProgramAddress(
      [owner.toBuffer(), programId.toBuffer(), mint.toBuffer()],
      associatedTokenProgramId
    );

    return address;
  }

}

export default RaydiumSwap
