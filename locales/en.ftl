start_command = 
    .description = Start the bot
language_command = 
    .description = Change language
setcommands_command =
    .description = Set bot commands

welcome = Welcome!
language = 
    .select = Please, select your language
    .changed = Language successfully changed!
admin =
    .commands-updated = Commands updated.
unhandled = Unrecognized command. Try /start

label =
    .create_wallet = Create Wallet
    .export_wallet = Export Wallet Info
    .buy = Buy
    .sell = Sell
    .wallet = Wallet
    .settings = Settings
    .export_key = Export Key
    .delete_wallet = Delete Wallet
    .back = Back
    .confirm = Confirm
    .cancel = Cancel
    .solscan = View on solscan
    .success = Success
    .raydium = Raydium
    .orca = Orca

text = 
    .welcome =
    <b>Welcome to ABC Bot</b>

    Lorem lpsum is simply dummy text of the printing and
    typesetting industry.Lorem lpsum has been the industry's
    standard dummy text over since the 1500s, when and
    unknown printer took a galley of type and scrambled it to
    make a type specime book.

    .create_wallet_amount =
    <b>Create Wallet Amount:</b>

    Please enter amount for create wallet
    
    .over_wallet_amount = You can't create over { $amount } wallets
    .invaild_wallet_amount = Please input corret amount
    .wallet_list = Wallet { $index }
    .wallet_detail =
    <b>Wallet Address:</b>
    
    <code>{ $address }</code>
    
    Sol: {$balance}

    .show_private_key=
    <b>PRIVATE KEY:</b>
    Your Private Key is:

    <code>{ $privateKey }</code>

    .wallet_no_exist=
    That wallet doesn't exist.

    .delete_wallet=
    <b>Delete Wallet</b>

    Are you sure you want to delete your ABC Wallet?

    WARNING: This action is irreversible!

    .input_token_address= Please input token address

    .invaild_token_address= Invaild token address

    .buy_text= Buying.....

    .sell_text= Selling.....

    .swap_notify= {$message}