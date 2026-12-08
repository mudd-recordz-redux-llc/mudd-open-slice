# Relay Bus v1.0.0

The first shippable cut.

## What it does
Carries working context between AI seats that cannot see each other. A chat
window, a coding agent, a desktop agent, a phone. Each one is capable and each
one is amnesiac. The bus is how the seat with the context hands off to the seat
with the hands.

## What's in it
- relaybus.py, 400 lines, no dependencies beyond the Python standard library
- Seven commands: init, send, inbox, read, ack, verify, laws
- A thirteen-key envelope schema that `verify` audits the whole folder against
- The six laws, printable at any time with `relaybus.py laws`
- One worked example envelope
- MIT license

## Requirements
Python 3.8 or newer. That is the entire dependency list.

## Install
Download, unzip, run. There is no installer because there is nothing to install.

    python3 relaybus.py init --dir ~/MUDD_MAIL
    export RELAYBUS_DIR=~/MUDD_MAIL

## Known ceiling
It does not sync, notify, authenticate, or resolve conflicts. Those four limits
are documented in the README under "What this free version does not do," on
purpose and up front. Bridges are boundaries.

Built at a kitchen table.
