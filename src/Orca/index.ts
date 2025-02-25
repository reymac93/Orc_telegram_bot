import { PublicKey, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, unpackAccount, getMint } from "@solana/spl-token";
import { AnchorProvider, Wallet } from "@coral-xyz/anchor";
import { DecimalUtil, Percentage } from "@orca-so/common-sdk";
import {
    WhirlpoolContext, buildWhirlpoolClient, ORCA_WHIRLPOOL_PROGRAM_ID,
    PDAUtil, swapQuoteByInputToken, IGNORE_CACHE
} from "@orca-so/whirlpools-sdk";
import { Decimal } from "decimal.js";
import bs58 from 'bs58'
import { config } from "#root/config.js";
import { BN } from 'bn.js';


export const swap = async (privateKey: string, tokenAddress: string, direction: "in" | "out") => {
    // Create WhirlpoolClient
    const wallet = new Wallet(Keypair.fromSecretKey(Uint8Array.from(bs58.decode(privateKey))))

    const provider = new AnchorProvider(config.connection, wallet, AnchorProvider.defaultOptions());

    const ctx = WhirlpoolContext.withProvider(provider, ORCA_WHIRLPOOL_PROGRAM_ID);
    const client = buildWhirlpoolClient(ctx);


    console.log("endpoint:", ctx.connection.rpcEndpoint);
    console.log("wallet pubkey:", ctx.wallet.publicKey.toBase58());

    // Token definition
    // devToken specification
    // https://everlastingsong.github.io/nebula/

    const mintB = new PublicKey(tokenAddress);
    const mintA = new PublicKey("So11111111111111111111111111111111111111112");
    const mintInfoA = await getMint(config.connection, mintA);
    const mintInfoB = await getMint(config.connection, mintB);
    const tokenB = { mint: mintB, decimals: mintInfoB.decimals };
    const tokenA = { mint: mintA, decimals: mintInfoA.decimals };

    // WhirlpoolsConfig account
    // devToken ecosystem / Orca Whirlpools
    const WHIRLPOOLS_CONFIG = new PublicKey("2LecshUwdy9xi7meFgHtFJQNSKk4KdTrcpvaB56dP2NQ");

    // Get devSOL/devUSDC whirlpool
    // Whirlpools are identified by 5 elements (Program, Config, mint address of the 1st token,
    // mint address of the 2nd token, tick spacing), similar to the 5 column compound primary key in DB
    const tick_spacing = 64;
    let whirlpool_pubkey, whirlpool;

    try {
        whirlpool_pubkey = PDAUtil.getWhirlpool(
            ORCA_WHIRLPOOL_PROGRAM_ID,
            WHIRLPOOLS_CONFIG,
            tokenA.mint, tokenB.mint, tick_spacing).publicKey;
        console.log("whirlpool_key:", whirlpool_pubkey.toBase58());
        whirlpool = await client.getPool(whirlpool_pubkey);
    } catch (error) {
        return { status: false, message: "Pool Id not found. This token can't swap" };
    }

    let amount_in;

    if (direction == 'in') {
        const solBalance = await getBalance(wallet);
        console.log('solBalance', solBalance);
        amount_in = new Decimal(solBalance * 0.9);
    } else {
        const tokenBalance = await getWalletBalance(wallet, tokenAddress);
        console.log('tokenBalance', tokenBalance);
        amount_in = new Decimal(tokenBalance as number);
    }



    const quote = await swapQuoteByInputToken(
        whirlpool,
        // Input token and amount
        direction == 'in' ? tokenA.mint : tokenB.mint,
        DecimalUtil.toBN(amount_in, direction == 'in' ? tokenA.decimals : tokenB.decimals),
        // Acceptable slippage (10/1000 = 1%)
        Percentage.fromFraction(10, 1000),
        ctx.program.programId,
        ctx.fetcher,
        IGNORE_CACHE,
    );

    // Output the estimation
    console.log("estimatedAmountIn:", DecimalUtil.fromBN(quote.estimatedAmountIn, direction == 'in' ? tokenA.decimals : tokenB.decimals).toString(), (direction == 'in' ? "tokenA" : "tokenB"));
    console.log("estimatedAmountOut:", DecimalUtil.fromBN(quote.estimatedAmountOut, direction == 'in' ? tokenB.decimals : tokenA.decimals).toString(), (direction == 'in' ? "tokenB" : "tokenA"));
    console.log("otherAmountThreshold:", DecimalUtil.fromBN(quote.otherAmountThreshold, direction == 'in' ? tokenB.decimals : tokenA.decimals).toString(), (direction == 'in' ? "tokenB" : "tokenA"));

    // Send the transaction
    try {
        const tx = await whirlpool.swap(quote);
        const signature = await tx.buildAndExecute();
        console.log("signature:", signature);
        // Wait for the transaction to complete
        const latest_blockhash = await ctx.connection.getLatestBlockhash();
        await ctx.connection.confirmTransaction({ signature, ...latest_blockhash }, "confirmed");
        return { status: true, message: signature };
    } catch (error) {
        return { status: false, message: 'Transaction failed. Please try again.' };
    }



}

export const getBalance = async (wallet: Wallet) => {
    try {
        const balance = await config.connection.getBalance(wallet.publicKey);
        return balance / LAMPORTS_PER_SOL;
    } catch (error) {
        console.error("Error:", error);
        return 0;
    }
};


export const getWalletBalance = async (wallet: Wallet, tokenAdress: string) => {
    const accounts = await config.connection.getTokenAccountsByOwner(
        wallet.publicKey,
        { programId: TOKEN_PROGRAM_ID }
    );

    // Deserialize token account data
    for (let i = 0; i < accounts.value.length; i++) {
        const value = accounts.value[i];

        // Deserialize
        const parsed_token_account = unpackAccount(value.pubkey, value.account);
        // Use the mint address to determine which token account is for which token
        const mint = parsed_token_account.mint;

        if (mint.toBase58() == tokenAdress) {
            const amount = parsed_token_account.amount;
            const mint = new PublicKey(tokenAdress);
            const mintInfo = await getMint(config.connection, mint);
            const ui_amount = DecimalUtil.fromBN(new BN(amount.toString()), mintInfo.decimals);
            return ui_amount;
        } else {
            return 0;
        }

    }

}


