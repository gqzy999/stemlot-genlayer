# Stemlot

[Browse the flower market](https://gqzy999.github.io/stemlot-genlayer/) · [Competing tulip orders](https://gqzy999.github.io/stemlot-genlayer/#0x4229d09aeeedd17fc47bc15a9fe9aba67f203375/3888743461)

A grower with limited inventory has to pack wholesale orders together. Giving roses to the first flexible buyer can leave a roses-only buyer empty-handed. Stemlot turns written substitution terms into buyer-approved constraints and clears the batch on-chain. The grower gets a CSV packing list. Each buyer sees a single variety, quantity and amount due, or an unfilled order at zero cost.

## Run a stall

1. Browse completed stalls and open the trade record without a wallet. To sell, connect your market pass, choose **Sell flowers**, enter the stock of roses, tulips and lilies, a single USD price per bunch and 2–4 orders to clear. Share the stall link.
2. From another wallet, request a whole quantity with a plain English note such as “Roses or tulips are equally fine. No lilies.” Use printable ASCII, 4–180 characters. Avoid conditional preferences or mixes.
3. Check the approved varieties and total. A quote holds no stock. Change the note or sign the exact terms. Each buyer gets one confirmed order. A changed quote invalidates the old terms.
4. The last confirmation clears all orders. Download the packing list. Each reserved buyer acknowledges collection once. When all reservations are collected the batch becomes COMPLETE. An unfilled order requires no action.

## Consensus and allocation

Every validator independently interprets the original note with GenLayer. The result must agree exactly on three bits in rose, tulip, lily order. The seller cannot set these bits. Malformed results map to 000 and are rejected. The contract checks feasibility against original stock, then binds the note, quantity, mask, buyer and stall. Language models can agree on an incorrect interpretation. This is why buyers review the result before any binding order.

At most 256 plans are examined. A plan must preserve stock across **all** orders and cannot split a purchase. Maximize buyers served, then bunches sold, then prefer earlier confirmed buyers and finally the lowest variety indices in order. Collection changes acknowledgement only. It never decrements stock twice.

Inventory is a grower declaration. Collection is a buyer attestation. Physical fulfillment and payment are outside the contract. Orders are irrevocable. A batch can remain open if too few buyers confirm, or cleared if buyers never acknowledge. One address does not guarantee one person. Use a small coordinated group.

## Stable Studionet evidence

Contract `0xDF21b124686bE98c1E85408AeB13967c1d42Eaa1` · [Deployment](https://explorer-studio.genlayer.com/tx/0x86a4e4e283acf26eeb2cff2394143663d2fa11d4d5b0649f7ae7677b4b5413be)

- [Script receipts](evidence/run.json) show four tulip bunches for the flexible buyer and four roses for the strict buyer, $35 each, leaving two lilies. The grower ordering, an expanded substitution mask and duplicate pickup produced BUYERS_ONLY, QUOTE_CHANGED and NO_RESERVATION. All three execution errors preserved the book.
- [Browser receipts](evidence/browser.json) show two buyers competing for two tulip bunches. The two-bunch order wins on volume at $13. The one-bunch order is UNFILLED at $0.

Chromium integration views · [Review the consensus terms](evidence/review.png) · [Second buyer after clearing](evidence/cleared.png)

## Signing and verification

Stable Studionet only, chain 61999, https://studio.genlayer.com/api. All submissions are public. Use a funded testnet account and keep personal data out of submissions. The site discovers injected wallets via EIP-6963 and EIP-1193 (MetaMask or OKX Wallet). Check the address, network and action before signing. If finality or the read fails, retain the transaction link and recheck before sending again. The initial example is a bundled snapshot. Check the live sync label before relying on it.

The browser run used real, temporary SDK accounts in an isolated Chromium integration build. The public site contains no test signer. Physical phones and live extension signing were not tested. [Desktop 1440×950](evidence/1440.png) and [emulated 390×844](evidence/390.png) show the public build. Checks include navigation, creation form, missing wallet handling, evidence and export.

Use Node 24 and Python 3.12 in a virtual environment.

```sh
npm ci --ignore-scripts
npm test
npm run build
python -m pip install genvm-linter==0.11.0
genvm-lint check contract.py
npm run verify
npm run dev
```

The local Python suite substitutes the VM and external responses. [Lint](evidence/lint.txt) uses the dependency declared in [contract.py](contract.py). [Read-only verification](evidence/verification.txt) checks deployed bytes, hashes, senders, decoded calls, FINALIZED, MAJORITY_AGREE, execution success or expected error, and both latest-final records. Intermediate snapshots are observations from the run. CI requires RPC access. The separate scripts/live.mjs integration fixture creates a fresh deployment and writes transactions. It is excluded from verification and CI.

Apache-2.0. Dependencies and bundled fonts retain their own licenses.
