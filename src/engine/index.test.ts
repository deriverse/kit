import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Address, AccountRole, getAddressDecoder, getAddressEncoder } from '@solana/kit';
import { Engine } from './index';
import { PROGRAM_ID, VERSION } from '../constants';
import {
  CommunityAccountHeaderModel,
  InstrAccountHeaderModel,
  RootStateModel,
  TokenStateModel,
} from '../structure_models';
import { AccountType, InstrMask } from '../types/enums';
import { findAccountsByTag, getAccountByTag, getTokenAccount } from './account-helpers';

// Mock account-helpers
vi.mock('./account-helpers', () => ({
  getAccountByTag: vi.fn().mockResolvedValue('MockAccountByTag1111111111111111' as Address),
  getInstrAccountByTag: vi.fn().mockResolvedValue('MockInstrAccount111111111111111' as Address),
  getTokenAccount: vi.fn().mockResolvedValue('MockTokenAccount11111111111111111' as Address),
  getTokenId: vi.fn().mockResolvedValue(1),
  getInstrId: vi.fn().mockResolvedValue(1),
  findClientPrimaryAccount: vi.fn().mockResolvedValue('MockClientPrimary1111111111111111' as Address),
  findClientCommunityAccount: vi.fn().mockResolvedValue('MockClientCommunity11111111111111' as Address),
  findAccountsByTag: vi.fn().mockResolvedValue([]),
  requireClientPrimaryAccount: (ctx: any) => {
    if (ctx.clientPrimaryAccount === null) throw new Error('Client primary account not found');
    return ctx.clientPrimaryAccount;
  },
  requireClientCommunityAccount: (ctx: any) => {
    if (ctx.clientCommunityAccount === null) throw new Error('Client community account not found');
    return ctx.clientCommunityAccount;
  },
  AccountHelperContext: {},
}));

// Mock instructions (deposit/withdraw)
vi.mock('./instructions', () => ({
  buildDepositInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([7]),
  }),
  buildWithdrawInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([8]),
  }),
  buildNewInstrumentInstructions: vi.fn().mockResolvedValue([
    {
      programAddress: 'MockProgram1111111111111111111111111' as Address,
      accounts: [],
      data: new Uint8Array([31]),
    },
  ]),
  buildSwapInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([14]),
  }),
  buildNewRefLinkInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([30]),
  }),
}));

// Mock spot-instructions
vi.mock('./spot-instructions', () => ({
  buildSpotLpInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([9]),
  }),
  buildNewSpotOrderInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([10]),
  }),
  buildNewSpotOrderInstructionUnchecked: vi.fn().mockReturnValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([110]),
  }),
  buildSpotQuotesReplaceInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([11]),
  }),
  buildSpotQuotesReplaceInstructionUnchecked: vi.fn().mockReturnValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([111]),
  }),
  buildSpotQuotesReplaceInstructionV2Unchecked: vi.fn().mockReturnValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([114]),
  }),
  buildSpotOrderCancelInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([12]),
  }),
  buildSpotOrderCancelInstructionUnchecked: vi.fn().mockReturnValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([112]),
  }),
  buildSpotMassCancelInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([13]),
  }),
  buildSpotMassCancelInstructionUnchecked: vi.fn().mockReturnValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([113]),
  }),
  SpotInstructionContext: {},
}));

// Mock perp-instructions
vi.mock('./perp-instructions', () => ({
  buildUpgradeToPerpInstructions: vi.fn().mockResolvedValue([
    {
      programAddress: 'MockProgram1111111111111111111111111' as Address,
      accounts: [],
      data: new Uint8Array([20]),
    },
  ]),
  buildPerpDepositInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([21]),
  }),
  buildPerpBuySeatInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([22]),
  }),
  buildPerpSellSeatInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([23]),
  }),
  buildNewPerpOrderInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([24]),
  }),
  buildPerpQuotesReplaceInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([25]),
  }),
  buildPerpOrderCancelInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([26]),
  }),
  buildPerpMassCancelInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([27]),
  }),
  buildPerpChangeLeverageInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([28]),
  }),
  buildPerpStatisticsResetInstruction: vi.fn().mockResolvedValue({
    programAddress: 'MockProgram1111111111111111111111111' as Address,
    accounts: [],
    data: new Uint8Array([29]),
  }),
  PerpInstructionContext: {},
}));

// Mock context-builders
vi.mock('./context-builders', () => ({
  getSpotContext: vi.fn().mockResolvedValue([]),
  getSpotOneSidedContext: vi.fn().mockResolvedValue([]),
  getPerpContext: vi.fn().mockResolvedValue([]),
}));

// Mock logs-decoder
vi.mock('./logs-decoder', () => ({
  decodeTransactionLogs: vi.fn().mockReturnValue([]),
}));

// Import mocked modules for assertions
import { buildDepositInstruction, buildWithdrawInstruction, buildNewInstrumentInstructions, buildSwapInstruction, buildNewRefLinkInstruction } from './instructions';
import {
  CachedSpotAccountMetas,
  buildSpotLpInstruction,
  buildNewSpotOrderInstruction,
  buildNewSpotOrderInstructionUnchecked,
  buildSpotQuotesReplaceInstruction,
  buildSpotQuotesReplaceInstructionUnchecked,
  buildSpotQuotesReplaceInstructionV2Unchecked,
  buildSpotOrderCancelInstruction,
  buildSpotOrderCancelInstructionUnchecked,
  buildSpotMassCancelInstruction,
  buildSpotMassCancelInstructionUnchecked,
} from './spot-instructions';

import {
  buildUpgradeToPerpInstructions,
  buildPerpDepositInstruction,
  buildPerpBuySeatInstruction,
  buildPerpSellSeatInstruction,
  buildNewPerpOrderInstruction,
  buildPerpQuotesReplaceInstruction,
  buildPerpOrderCancelInstruction,
  buildPerpMassCancelInstruction,
  buildPerpChangeLeverageInstruction,
  buildPerpStatisticsResetInstruction,
} from './perp-instructions';

// Mock RPC for testing
const createMockRpc = () => ({
  getAccountInfo: vi.fn().mockReturnValue({ send: vi.fn().mockResolvedValue({ value: null }) }),
  getMultipleAccounts: vi.fn().mockReturnValue({ send: vi.fn() }),
  getProgramAccounts: vi.fn().mockReturnValue({ send: vi.fn() }),
  getSlot: vi.fn().mockReturnValue({ send: vi.fn().mockResolvedValue(BigInt(12345)) }),
  getMinimumBalanceForRentExemption: vi.fn().mockReturnValue({ send: vi.fn().mockResolvedValue(BigInt(1000000)) }),
});

// Helper to create mock token
function createMockToken(id: number, decimals: number = 9): TokenStateModel {
  const token = new TokenStateModel();
  token.id = id;
  token.mask = decimals;
  return token;
}

// Helper to create mock instrument header
function createMockInstrHeader(instrId: number): InstrAccountHeaderModel {
  const header = new InstrAccountHeaderModel();
  header.instrId = instrId;
  header.assetTokenId = 1;
  header.crncyTokenId = 2;
  header.mask = 0;
  header.mapsAddress = 'MockMapsAddress111111111111111111111' as Address;
  header.perpMapsAddress = 'MockPerpMapsAddress1111111111111111' as Address;
  header.lutAddress = 'MockLutAddress1111111111111111111111' as Address;
  header.perpClientsCount = 10;
  return header;
}

// Helper to create mock instruments map
function createMockInstrumentsMap(): Map<number, any> {
  const map = new Map();
  map.set(1, {
    address: 'MockInstrAddress111111111111111111111' as Address,
    header: createMockInstrHeader(1),
    spotBids: [],
    spotAsks: [],
    perpBids: [],
    perpAsks: [],
  });
  return map;
}

function createCachedSpotAccountMetas(): CachedSpotAccountMetas {
  return {
    spotContext: [{ address: 'CachedSpotContext111111111111111' as Address, role: AccountRole.WRITABLE }],
    spotBidContext: [{ address: 'CachedSpotBidContext111111111111' as Address, role: AccountRole.WRITABLE }],
    spotAskContext: [{ address: 'CachedSpotAskContext111111111111' as Address, role: AccountRole.WRITABLE }],
  };
}

// Helper to create mock tokens map
function createMockTokensMap(): Map<number, TokenStateModel> {
  const map = new Map();
  map.set(0, createMockToken(0, 9)); // DRVS token
  map.set(1, createMockToken(1, 9));
  map.set(2, createMockToken(2, 6));
  return map;
}

// Helper to setup engine with client connected
async function setupEngineWithClient(): Promise<{ engine: Engine; mockRpc: ReturnType<typeof createMockRpc> }> {
  const mockRpc = createMockRpc();
  const engine = new Engine(mockRpc as any);

  // Setup required state
  engine.tokens = createMockTokensMap();
  engine.instruments = createMockInstrumentsMap();
  engine.rootAccount = 'MockRootAccount11111111111111111111' as Address;
  engine.communityAccount = 'MockCommunityAccount111111111111111' as Address;
  (engine as any).drvsAuthority = 'MockDrvsAuthority11111111111111111' as Address;
  (engine as any).rootStateModel = new RootStateModel();
  (engine as any).rootStateModel.tokensCount = 3;
  (engine as any).rootStateModel.instrCount = 1;

  // Setup client state directly (bypass setSigner complexity)
  (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
  (engine as any).clientPrimaryAccount = 'MockClientPrimary1111111111111111' as Address;
  (engine as any).clientCommunityAccount = 'MockClientCommunity11111111111111' as Address;
  (engine as any).originalClientId = 12345;

  // Mock updateInstrData to avoid RPC calls
  vi.spyOn(engine, 'updateInstrData').mockResolvedValue(undefined);
  (engine as any).spotAccountMetasByInstrId.set(1, createCachedSpotAccountMetas());

  return { engine, mockRpc };
}

describe('Engine class', () => {
  describe('constructor', () => {
    it('uses default PROGRAM_ID when not provided', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      expect(engine.programId).toBe(PROGRAM_ID);
    });

    it('uses default VERSION when not provided', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      expect(engine.version).toBe(VERSION);
    });

    it('uses default commitment (confirmed) when not provided', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      expect(engine.commitment).toBe('confirmed');
    });

    it('accepts custom programId', () => {
      const mockRpc = createMockRpc();
      const customProgramId = 'CustomProgramId11111111111111111111111111111' as any;
      const engine = new Engine(mockRpc as any, { programId: customProgramId });
      expect(engine.programId).toBe(customProgramId);
    });

    it('accepts custom version', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any, { version: 2 });
      expect(engine.version).toBe(2);
    });

    it('accepts custom commitment', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any, { commitment: 'finalized' });
      expect(engine.commitment).toBe('finalized');
    });

    it('accepts uiNumbers option', () => {
      const mockRpc = createMockRpc();
      // Default is true, test with false
      const engine = new Engine(mockRpc as any, { uiNumbers: false });
      // uiNumbers is private, so we can't directly test it
      // But it should not throw
      expect(engine).toBeDefined();
    });
  });

  describe('logsDecode', () => {
    it('returns empty array for error logs', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      // Initialize empty maps for the test
      (engine as any).instruments = new Map();
      (engine as any).tokens = new Map();

      const errorLogs = ['Program returned error: insufficient funds'];
      const result = engine.logsDecode(errorLogs);
      expect(result).toEqual([]);
    });

    it('returns empty array for logs starting with Error', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      (engine as any).instruments = new Map();
      (engine as any).tokens = new Map();

      const errorLogs = ['Program logged: "Error: some error"'];
      const result = engine.logsDecode(errorLogs);
      expect(result).toEqual([]);
    });

    it('returns empty array for non-program data logs', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      (engine as any).instruments = new Map();
      (engine as any).tokens = new Map();

      const otherLogs = ['Program invoke', 'Some other log'];
      const result = engine.logsDecode(otherLogs);
      expect(result).toEqual([]);
    });

    it('returns empty array for empty log array', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      (engine as any).instruments = new Map();
      (engine as any).tokens = new Map();

      const result = engine.logsDecode([]);
      expect(result).toEqual([]);
    });
  });

  describe('initial state', () => {
    it('has undefined rootAccount before initialization', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      expect(engine.rootAccount).toBeUndefined();
    });

    it('has undefined tokens and instruments before initialization', () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      expect(engine.tokens).toBeUndefined();
      expect(engine.instruments).toBeUndefined();
    });
  });
});

// ============================================
// INSTRUCTION METHOD BEHAVIOR TESTS
// ============================================

describe('Engine.initialize', () => {
  const DRVS_MINT = key(1);
  const ASSET_MINT = key(2);
  const CRNCY_MINT = key(3);
  const NO_INSTR_MINT = key(4);

  function key(byte: number): Address {
    return getAddressDecoder().decode(new Uint8Array(32).fill(byte));
  }

  const encode = (data: Buffer) => [data.toString('base64'), 'base64'] as const;

  function tokenAccount(id: number, mint: Address): Buffer {
    const data = Buffer.alloc(TokenStateModel.LENGTH);
    data.set(getAddressEncoder().encode(mint), TokenStateModel.OFFSET_ADDRESS);
    data.writeUInt32LE(id, TokenStateModel.OFFSET_ID);
    return data;
  }

  // Token accounts live at `token:<mint>`; `tokens` are the ones the venue has registered.
  function setup(tokens: Map<Address, Buffer>, tokensCount = tokens.size) {
    const root = Buffer.alloc(RootStateModel.LENGTH);
    root.set(getAddressEncoder().encode(DRVS_MINT), RootStateModel.OFFSET_DRVS_MINT_ADDRESS);
    root.writeUInt32LE(tokensCount, RootStateModel.OFFSET_TOKENS_COUNT);

    const instr = Buffer.alloc(InstrAccountHeaderModel.LENGTH);
    instr.writeUInt32LE(3, InstrAccountHeaderModel.OFFSET_INSTR_ID);
    instr.writeUInt32LE(1, InstrAccountHeaderModel.OFFSET_ASSET_TOKEN_ID);
    instr.writeUInt32LE(2, InstrAccountHeaderModel.OFFSET_CRNCY_TOKEN_ID);
    instr.writeUInt32LE(9, InstrAccountHeaderModel.OFFSET_ASSET_TOKEN_DECS_COUNT);
    instr.writeUInt32LE(InstrMask.READY_TO_PERP_UPGRADE, InstrAccountHeaderModel.OFFSET_MASK);
    instr.set(getAddressEncoder().encode(ASSET_MINT), InstrAccountHeaderModel.OFFSET_ASSET_MINT);
    instr.set(getAddressEncoder().encode(CRNCY_MINT), InstrAccountHeaderModel.OFFSET_CRNCY_MINT);

    const accounts = new Map<string, Buffer>([
      ['root', root],
      ['community', Buffer.alloc(CommunityAccountHeaderModel.LENGTH)],
    ]);
    tokens.forEach((data, mint) => accounts.set(`token:${mint}`, data));
    vi.mocked(getAccountByTag).mockImplementation(
      async (_ctx, tag) => (tag === AccountType.ROOT ? 'root' : 'community') as Address,
    );
    vi.mocked(getTokenAccount).mockImplementation(async (_ctx, mint) => `token:${mint}` as Address);
    vi.mocked(findAccountsByTag).mockReset();
    vi.mocked(findAccountsByTag).mockImplementation(async (_ctx, tag, slice) => {
      const found = tag === AccountType.INSTR ? [instr] : [...tokens.values()];
      return found.map((account) => {
        const data = slice ? account.subarray(slice.offset, slice.offset + slice.length) : account;
        return { pubkey: 'MockInstrAddress111111111111111111111', account: { data: encode(data) } };
      }) as any;
    });
    const mockRpc = createMockRpc();
    mockRpc.getMultipleAccounts.mockImplementation((addresses: string[]) => ({
      send: async () => ({
        value: addresses.map((address) => {
          const data = accounts.get(address);
          return data ? { data: encode(data) } : null;
        }),
      }),
    }));

    return { engine: new Engine(mockRpc as any), mockRpc };
  }

  const scans = () => vi.mocked(findAccountsByTag).mock.calls.map(([, tag]) => tag);

  it('reads the instrument mask at its own offset, not the asset decimals', async () => {
    const { engine } = setup(new Map());
    expect(await engine.initialize()).toBe(true);

    const header = engine.instruments.get(3)!.header;
    expect(header.assetTokenId).toBe(1);
    expect(header.crncyTokenId).toBe(2);
    expect(header.mask).toBe(InstrMask.READY_TO_PERP_UPGRADE);
  });

  it('loads DRVS and the tokens of the instruments with one program scan', async () => {
    const { engine } = setup(
      new Map([
        [DRVS_MINT, tokenAccount(0, DRVS_MINT)],
        [ASSET_MINT, tokenAccount(1, ASSET_MINT)],
        [CRNCY_MINT, tokenAccount(2, CRNCY_MINT)],
      ]),
    );
    expect(await engine.initialize()).toBe(true);

    expect(scans()).toEqual([AccountType.INSTR]);
    expect([...engine.tokens].map(([id, token]) => [id, token.address])).toEqual([
      [0, DRVS_MINT],
      [1, ASSET_MINT],
      [2, CRNCY_MINT],
    ]);
  });

  it('scans the tokens when one of the root account is named by no instrument', async () => {
    // The root account was read before the token of id 3 was registered: it counts three, and three are found by mint.
    const { engine } = setup(
      new Map([
        [DRVS_MINT, tokenAccount(0, DRVS_MINT)],
        [NO_INSTR_MINT, tokenAccount(1, NO_INSTR_MINT)],
        [CRNCY_MINT, tokenAccount(2, CRNCY_MINT)],
        [ASSET_MINT, tokenAccount(3, ASSET_MINT)],
      ]),
      3,
    );
    expect(await engine.initialize()).toBe(true);

    expect(scans()).toEqual([AccountType.INSTR, AccountType.TOKEN]);
    expect(engine.tokens.get(1)!.address).toBe(NO_INSTR_MINT);
    expect(engine.tokens.size).toBe(4);
  });

  // Run `during` when the token accounts are asked for.
  function onTokenRead(mockRpc: ReturnType<typeof createMockRpc>, during: () => void) {
    const read = mockRpc.getMultipleAccounts.getMockImplementation()!;
    mockRpc.getMultipleAccounts.mockImplementation((addresses: string[]) => ({
      send: async () => {
        if (addresses[0] !== 'root') during();
        return read(addresses).send();
      },
    }));
  }

  it('shows no instrument until its tokens are loaded', async () => {
    const { engine, mockRpc } = setup(new Map());
    onTokenRead(mockRpc, () => {
      expect(engine.instruments.size).toBe(0);
      throw new Error('HTTP 429');
    });
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await engine.initialize()).toBe(false);
    expect(logged).toHaveBeenCalledWith('Initialization failed:', new Error('HTTP 429'));
    logged.mockRestore();

    expect(engine.instruments.size).toBe(0);
  });

  it('keeps an instrument added while it runs', async () => {
    const { engine, mockRpc } = setup(new Map());
    onTokenRead(mockRpc, () => engine.instruments.set(7, createMockInstrumentsMap().get(1)));

    expect(await engine.initialize()).toBe(true);
    expect([...engine.instruments.keys()].sort()).toEqual([3, 7]);
  });

  it('keeps the known tokens while it runs again', async () => {
    const { engine, mockRpc } = setup(new Map([[DRVS_MINT, tokenAccount(0, DRVS_MINT)]]));
    expect(await engine.initialize()).toBe(true);
    let known: number[] = [];
    onTokenRead(mockRpc, () => (known = [...engine.tokens.keys()]));

    expect(await engine.initialize()).toBe(true);
    expect(known).toEqual([0]);
  });
});

describe('Engine instruction methods', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('depositInstruction', () => {
    it('throws when wallet not connected', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);

      await expect(engine.depositInstruction({ tokenId: 1, amount: 100 })).rejects.toThrow('Wallet');
    });

    it('calls buildDepositInstruction with correct args', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.depositInstruction({ tokenId: 1, amount: 100 });

      expect(buildDepositInstruction).toHaveBeenCalledWith(
        expect.objectContaining({
          programId: engine.programId,
          tokens: engine.tokens,
          instruments: engine.instruments,
        }),
        { tokenId: 1, amount: 100 },
        expect.any(Boolean),
        expect.any(Function),
      );
    });

    it('returns instruction from builder', async () => {
      const { engine } = await setupEngineWithClient();

      const result = await engine.depositInstruction({ tokenId: 1, amount: 100 });

      expect(result).toBeDefined();
      expect(result.data![0]).toBe(7); // deposit tag
    });
  });

  describe('withdrawInstruction', () => {
    it('throws when client account not found', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.tokens = createMockTokensMap();
      engine.instruments = createMockInstrumentsMap();

      // Set signer but no client account
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;

      await expect(engine.withdrawInstruction({ tokenId: 1, amount: 50 })).rejects.toThrow('Client account not found');
    });

    it('calls buildWithdrawInstruction with correct args', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.withdrawInstruction({ tokenId: 1, amount: 50 });

      expect(buildWithdrawInstruction).toHaveBeenCalledWith(
        expect.objectContaining({
          programId: engine.programId,
          tokens: engine.tokens,
        }),
        { tokenId: 1, amount: 50 },
      );
    });
  });

  describe('spotLpInstruction', () => {
    it('throws when client account not found', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.tokens = createMockTokensMap();
      engine.instruments = createMockInstrumentsMap();

      // Set signer but no client account
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;

      await expect(engine.spotLpInstruction({ instrId: 1, side: 0, amount: 100 })).rejects.toThrow(
        'Client account not found',
      );
    });

    it('calls buildSpotLpInstruction with correct args', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.spotLpInstruction({ instrId: 1, side: 0, amount: 100 });

      expect(buildSpotLpInstruction).toHaveBeenCalledWith(
        expect.objectContaining({
          programId: engine.programId,
        }),
        { instrId: 1, side: 0, amount: 100 },
        expect.any(Object),
      );
    });
  });

  describe('newSpotOrderInstruction', () => {
    it('throws when client account not found', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.tokens = createMockTokensMap();
      engine.instruments = createMockInstrumentsMap();

      // Set signer but no client account
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;

      await expect(engine.newSpotOrderInstruction({ instrId: 1, side: 0, price: 100, qty: 10 })).rejects.toThrow(
        'Client account not found',
      );
    });

    it('calls buildNewSpotOrderInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.newSpotOrderInstruction({ instrId: 1, side: 0, price: 100, qty: 10 });

      expect(buildNewSpotOrderInstruction).toHaveBeenCalled();
    });
  });

  describe('spotQuotesReplaceInstruction', () => {
    it('calls buildSpotQuotesReplaceInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.spotQuotesReplaceInstruction({
        instrId: 1,
        orders: [
          { newPrice: 99, newQty: 10, oldId: 1, side: 0 },
          { newPrice: 101, newQty: 10, oldId: 2, side: 1 },
        ],
      });

      expect(buildSpotQuotesReplaceInstruction).toHaveBeenCalled();
    });
  });

  describe('spotOrderCancelInstruction', () => {
    it('calls buildSpotOrderCancelInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.spotOrderCancelInstruction({ instrId: 1, orderId: 12345, side: 0 });

      expect(buildSpotOrderCancelInstruction).toHaveBeenCalled();
    });
  });

  describe('spotMassCancelInstruction', () => {
    it('calls buildSpotMassCancelInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.spotMassCancelInstruction({ instrId: 1 });

      expect(buildSpotMassCancelInstruction).toHaveBeenCalled();
    });
  });

  describe('unchecked spot instruction methods', () => {
    it('newSpotOrderInstructionUnchecked returns a synchronous instruction without update or client RPC checks', async () => {
      const { engine, mockRpc } = await setupEngineWithClient();
      const args = { instrId: 1, side: 0, price: 100, qty: 10 };

      const result = engine.newSpotOrderInstructionUnchecked(args);

      expect(result.data![0]).toBe(110);
      expect(buildNewSpotOrderInstructionUnchecked).toHaveBeenCalledWith(
        expect.objectContaining({
          clientPrimaryAccount: 'MockClientPrimary1111111111111111',
          clientCommunityAccount: 'MockClientCommunity11111111111111',
        }),
        args,
        expect.any(Object),
        expect.any(Object),
      );
      expect(engine.updateInstrData as any).not.toHaveBeenCalled();
      expect(mockRpc.getAccountInfo).not.toHaveBeenCalled();
    });

    it('spotQuotesReplaceInstructionUnchecked returns a synchronous instruction without update or client RPC checks', async () => {
      const { engine, mockRpc } = await setupEngineWithClient();
      const args = {
        instrId: 1,
        orders: [
          { newPrice: 99, newQty: 10, oldId: 1, side: 0 },
          { newPrice: 101, newQty: 10, oldId: 2, side: 1 },
        ],
      };

      const result = engine.spotQuotesReplaceInstructionUnchecked(args);

      expect(result.data![0]).toBe(111);
      expect(buildSpotQuotesReplaceInstructionUnchecked).toHaveBeenCalledWith(
        expect.objectContaining({
          clientPrimaryAccount: 'MockClientPrimary1111111111111111',
          clientCommunityAccount: 'MockClientCommunity11111111111111',
        }),
        args,
        expect.any(Object),
        expect.any(Object),
      );
      expect(engine.updateInstrData as any).not.toHaveBeenCalled();
      expect(mockRpc.getAccountInfo).not.toHaveBeenCalled();
    });

    it('spotQuotesReplaceInstructionV2Unchecked returns a synchronous instruction without update or client RPC checks', async () => {
      const { engine, mockRpc } = await setupEngineWithClient();
      const args = {
        instrId: 1,
        priceTick: 0.000001,
        quantityTick: 0.001,
        orders: [
          { newPrice: 99, newQty: 10, oldId: 1, side: 0 },
          { newPrice: 101, newQty: 10, oldId: 2, side: 1 },
        ],
      };

      const result = engine.spotQuotesReplaceInstructionV2Unchecked(args);

      expect(result.data![0]).toBe(114);
      expect(buildSpotQuotesReplaceInstructionV2Unchecked).toHaveBeenCalledWith(
        expect.objectContaining({
          clientPrimaryAccount: 'MockClientPrimary1111111111111111',
          clientCommunityAccount: 'MockClientCommunity11111111111111',
        }),
        args,
        expect.any(Object),
        expect.any(Object),
      );
      expect(engine.updateInstrData as any).not.toHaveBeenCalled();
      expect(mockRpc.getAccountInfo).not.toHaveBeenCalled();
    });

    it('spotOrderCancelInstructionUnchecked returns a synchronous instruction without update or client RPC checks', async () => {
      const { engine, mockRpc } = await setupEngineWithClient();
      const args = { instrId: 1, orderId: 12345, side: 0 };

      const result = engine.spotOrderCancelInstructionUnchecked(args);

      expect(result.data![0]).toBe(112);
      expect(buildSpotOrderCancelInstructionUnchecked).toHaveBeenCalledWith(
        expect.objectContaining({
          clientPrimaryAccount: 'MockClientPrimary1111111111111111',
        }),
        args,
        expect.any(Object),
        expect.any(Object),
      );
      expect(engine.updateInstrData as any).not.toHaveBeenCalled();
      expect(mockRpc.getAccountInfo).not.toHaveBeenCalled();
    });

    it('spotMassCancelInstructionUnchecked returns a synchronous instruction without update or client RPC checks', async () => {
      const { engine, mockRpc } = await setupEngineWithClient();
      const args = { instrId: 1 };

      const result = engine.spotMassCancelInstructionUnchecked(args);

      expect(result.data![0]).toBe(113);
      expect(buildSpotMassCancelInstructionUnchecked).toHaveBeenCalledWith(
        expect.objectContaining({
          clientPrimaryAccount: 'MockClientPrimary1111111111111111',
        }),
        args,
        expect.any(Object),
        expect.any(Object),
      );
      expect(engine.updateInstrData as any).not.toHaveBeenCalled();
      expect(mockRpc.getAccountInfo).not.toHaveBeenCalled();
    });

    it('throws when unchecked spot instruction signer is missing', async () => {
      const { engine } = await setupEngineWithClient();
      (engine as any).signer = null;

      expect(() => engine.newSpotOrderInstructionUnchecked({ instrId: 1, side: 0, price: 100, qty: 10 })).toThrow(
        'Wallet is not connected',
      );
    });

    it('throws when unchecked spot instruction cached client primary account is missing', async () => {
      const { engine } = await setupEngineWithClient();
      (engine as any).clientPrimaryAccount = null;

      expect(() => engine.newSpotOrderInstructionUnchecked({ instrId: 1, side: 0, price: 100, qty: 10 })).toThrow(
        'Client primary account not found',
      );
    });

    it('throws when unchecked spot instruction cached client community account is missing', async () => {
      const { engine } = await setupEngineWithClient();
      (engine as any).clientCommunityAccount = null;

      expect(() => engine.spotQuotesReplaceInstructionUnchecked({
        instrId: 1,
        orders: [{ newPrice: 99, newQty: 10, oldId: 1, side: 0 }],
      })).toThrow('Client community account not found');
    });

    it('throws when unchecked spot instruction instrument is missing', async () => {
      const { engine } = await setupEngineWithClient();

      expect(() => engine.spotMassCancelInstructionUnchecked({ instrId: 999 })).toThrow('Instrument not found');
    });

    it('throws when unchecked spot instruction data is not loaded', async () => {
      const { engine } = await setupEngineWithClient();
      engine.instruments.get(1)!.header.mapsAddress = undefined as any;

      expect(() => engine.spotMassCancelInstructionUnchecked({ instrId: 1 })).toThrow('Spot instrument data not loaded');
    });

    it('throws when unchecked spot instruction cached context is not loaded', async () => {
      const { engine } = await setupEngineWithClient();
      (engine as any).spotAccountMetasByInstrId.clear();

      expect(() => engine.spotOrderCancelInstructionUnchecked({ instrId: 1, orderId: 12345, side: 0 })).toThrow(
        'Spot instrument context not loaded',
      );
    });
  });

  describe('swapInstruction', () => {
    it('works without client accounts set', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.tokens = createMockTokensMap();
      engine.instruments = createMockInstrumentsMap();
      engine.rootAccount = 'MockRootAccount11111111111111111111' as Address;
      (engine as any).drvsAuthority = 'MockDrvsAuthority11111111111111111' as Address;
      (engine as any).rootStateModel = new RootStateModel();
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;
      (engine as any).clientCommunityAccount = null;
      vi.spyOn(engine, 'updateInstrData').mockResolvedValue(undefined);

      const result = await engine.swapInstruction({
        assetMint: 'AssetMint1111111111111111111111111111' as Address,
        crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
        amount: 100,
        limitPrice: 100,
        crncyInput: true,
        minAmountOut: 0,
      });

      expect(result).toBeDefined();
      expect(buildSwapInstruction).toHaveBeenCalled();
    });

    it('calls buildSwapInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.swapInstruction({
        assetMint: 'AssetMint1111111111111111111111111111' as Address,
        crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
        amount: 100,
        limitPrice: 100,
        crncyInput: true,
        minAmountOut: 0,
      });

      expect(buildSwapInstruction).toHaveBeenCalled();
    });

    it('should not call buildSwapInstruction because minAmountOut below 0', async () => {
      const { engine } = await setupEngineWithClient();

      await expect(
        engine.swapInstruction({
          assetMint: 'AssetMint1111111111111111111111111111' as Address,
          crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
          amount: 100,
          limitPrice: 100,
          crncyInput: true,
          minAmountOut: -0.005,
        }),
      ).rejects.toThrow();
    });
  });

  // Perp instructions
  describe('upgradeToPerpInstructions', () => {
    it('throws when wallet not connected', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.instruments = createMockInstrumentsMap();

      await expect(engine.upgradeToPerpInstructions({ instrId: 1 })).rejects.toThrow('Wallet is not connected');
    });

    it('calls buildUpgradeToPerpInstructions', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.upgradeToPerpInstructions({ instrId: 1 });

      expect(buildUpgradeToPerpInstructions).toHaveBeenCalled();
    });
  });

  describe('perpDepositInstruction', () => {
    it('throws when client account not found', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.tokens = createMockTokensMap();
      engine.instruments = createMockInstrumentsMap();

      // Set signer but no client account
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;

      await expect(engine.perpDepositInstruction({ instrId: 1, amount: 100 })).rejects.toThrow(
        'Client account not found',
      );
    });

    it('calls buildPerpDepositInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpDepositInstruction({ instrId: 1, amount: 100 });

      expect(buildPerpDepositInstruction).toHaveBeenCalled();
    });
  });

  describe('perpBuySeatInstruction', () => {
    it('calls buildPerpBuySeatInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpBuySeatInstruction({ instrId: 1, amount: 50 });

      expect(buildPerpBuySeatInstruction).toHaveBeenCalled();
    });
  });

  describe('perpSellSeatInstruction', () => {
    it('calls buildPerpSellSeatInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpSellSeatInstruction({ instrId: 1 });

      expect(buildPerpSellSeatInstruction).toHaveBeenCalled();
    });
  });

  describe('newPerpOrderInstruction', () => {
    it('calls buildNewPerpOrderInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.newPerpOrderInstruction({ instrId: 1, side: 0, price: 100, qty: 10 });

      expect(buildNewPerpOrderInstruction).toHaveBeenCalled();
    });
  });

  describe('perpQuotesReplaceInstruction', () => {
    it('calls buildPerpQuotesReplaceInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpQuotesReplaceInstruction({
        instrId: 1,
        orders: [
          { newPrice: 99, newQty: 10, oldId: 1, side: 0 },
          { newPrice: 101, newQty: 10, oldId: 2, side: 1 },
        ],
      });

      expect(buildPerpQuotesReplaceInstruction).toHaveBeenCalled();
    });
  });

  describe('perpOrderCancelInstruction', () => {
    it('calls buildPerpOrderCancelInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpOrderCancelInstruction({ instrId: 1, orderId: 12345, side: 0 });

      expect(buildPerpOrderCancelInstruction).toHaveBeenCalled();
    });
  });

  describe('perpMassCancelInstruction', () => {
    it('calls buildPerpMassCancelInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpMassCancelInstruction({ instrId: 1 });

      expect(buildPerpMassCancelInstruction).toHaveBeenCalled();
    });
  });

  describe('perpChangeLeverageInstruction', () => {
    it('calls buildPerpChangeLeverageInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpChangeLeverageInstruction({ instrId: 1, leverage: 5 });

      expect(buildPerpChangeLeverageInstruction).toHaveBeenCalled();
    });
  });

  describe('perpStatisticsResetInstruction', () => {
    it('calls buildPerpStatisticsResetInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.perpStatisticsResetInstruction({ instrId: 1 });

      expect(buildPerpStatisticsResetInstruction).toHaveBeenCalled();
    });
  });

  describe('newRefLinkInstruction', () => {
    it('calls buildNewRefLinkInstruction', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.newRefLinkInstruction();

      expect(buildNewRefLinkInstruction).toHaveBeenCalled();
    });
  });

  describe('newInstrumentInstructions', () => {
    it('works without client accounts set', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      engine.tokens = createMockTokensMap();
      engine.instruments = createMockInstrumentsMap();
      engine.rootAccount = 'MockRootAccount11111111111111111111' as Address;
      (engine as any).drvsAuthority = 'MockDrvsAuthority11111111111111111' as Address;
      (engine as any).rootStateModel = new RootStateModel();
      (engine as any).rootStateModel.tokensCount = 3;
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;
      (engine as any).clientCommunityAccount = null;

      const result = await engine.newInstrumentInstructions({
        assetMint: 'AssetMint1111111111111111111111111111' as Address,
        crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
        initialPrice: 100,
      });

      expect(result).toBeDefined();
      expect(buildNewInstrumentInstructions).toHaveBeenCalled();
    });

    it('throws when wallet not connected', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);

      await expect(
        engine.newInstrumentInstructions({
          assetMint: 'AssetMint1111111111111111111111111111' as Address,
          crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
          initialPrice: 100,
          mask: 0,
          minQty: 0,
          fixedFeeRate: 0,
        }),
      ).rejects.toThrow('Wallet is not connected');
    });

    it('calls buildNewInstrumentInstructions', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.newInstrumentInstructions({
        assetMint: 'AssetMint1111111111111111111111111111' as Address,
        crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
        initialPrice: 100,
        mask: 0,
        minQty: 0,
        fixedFeeRate: 0,
      });

      expect(buildNewInstrumentInstructions).toHaveBeenCalled();
    });

    it('applies default values for mask, minQty, and fixedFeeRate when omitted', async () => {
      const { engine } = await setupEngineWithClient();

      await engine.newInstrumentInstructions({
        assetMint: 'AssetMint1111111111111111111111111111' as Address,
        crncyMint: 'CrncyMint1111111111111111111111111111' as Address,
        initialPrice: 100,
      });

      expect(buildNewInstrumentInstructions).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          mask: 0,
          minQty: 1,
          fixedFeeRate: 0,
        }),
        expect.any(Function),
        expect.any(Function),
        expect.any(Function),
      );
    });
  });

  describe('getClientData', () => {
    it('throws when client not found', async () => {
      const mockRpc = createMockRpc();
      const engine = new Engine(mockRpc as any);
      (engine as any).signer = 'MockSigner1111111111111111111111111111' as Address;
      (engine as any).clientPrimaryAccount = null;

      await expect(engine.getClientData()).rejects.toThrow('Client account not found');
    });
  });

  describe('getClientSpotOrdersInfo', () => {
    it('throws for invalid instrument', async () => {
      const { engine } = await setupEngineWithClient();

      await expect(engine.getClientSpotOrdersInfo({ instrId: 999, clientId: 1 })).rejects.toThrow(
        'Invalid Instrument ID',
      );
    });
  });

  describe('getClientPerpOrdersInfo', () => {
    it('throws for invalid instrument', async () => {
      const { engine } = await setupEngineWithClient();

      await expect(engine.getClientPerpOrdersInfo({ instrId: 999, clientId: 1 })).rejects.toThrow(
        'Invalid Instrument ID',
      );
    });
  });

  describe('getClientSpotOrders', () => {
    it('throws when originalClientId is null', async () => {
      const { engine } = await setupEngineWithClient();
      (engine as any).originalClientId = null;

      await expect(
        engine.getClientSpotOrders({ instrId: 1, bidsEntry: 0, bidsCount: 0, asksEntry: 0, asksCount: 0 }),
      ).rejects.toThrow('Original client ID not found');
    });
  });

  describe('getClientPerpOrders', () => {
    it('throws when originalClientId is null', async () => {
      const { engine } = await setupEngineWithClient();
      (engine as any).originalClientId = null;

      await expect(
        engine.getClientPerpOrders({ instrId: 1, bidsEntry: 0, bidsCount: 0, asksEntry: 0, asksCount: 0 }),
      ).rejects.toThrow('Original client ID not found');
    });
  });
});

// ============================================
// DATA UPDATE METHOD TESTS
// ============================================

describe('Engine data update methods', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('addToken', () => {
    it('throws when getAccountInfo returns null', async () => {
      const mockRpc = createMockRpc();
      mockRpc.getAccountInfo = vi.fn().mockReturnValue({
        send: vi.fn().mockResolvedValue({ value: null }),
      });
      const engine = new Engine(mockRpc as any);
      (engine as any).rootStateModel = { tokensCount: 10 };

      await expect(engine.addToken('TokenAccount111111111111111111111' as Address)).rejects.toThrow(
        'Add Token Failed: getAccountInfo',
      );
    });
  });

  describe('addInstr', () => {
    it('throws when getAccountInfo returns null', async () => {
      const mockRpc = createMockRpc();
      mockRpc.getAccountInfo = vi.fn().mockReturnValue({
        send: vi.fn().mockResolvedValue({ value: null }),
      });
      const engine = new Engine(mockRpc as any);
      (engine as any).rootStateModel = { instrCount: 10 };

      await expect(engine.addInstr('InstrAccount111111111111111111111' as Address)).rejects.toThrow(
        'Add Instrument Failed: getAccountInfo',
      );
    });
  });

  describe('updateCommunity', () => {
    it('throws when getAccountInfo returns null', async () => {
      const mockRpc = createMockRpc();
      mockRpc.getAccountInfo = vi.fn().mockReturnValue({
        send: vi.fn().mockResolvedValue({ value: null }),
      });
      const engine = new Engine(mockRpc as any);
      engine.communityAccount = 'CommunityAccount1111111111111111111' as Address;

      await expect(engine.updateCommunity()).rejects.toThrow('Community Account: GetAccountInfo Failed');
    });
  });

  describe('updateRoot', () => {
    it('throws when getAccountInfo returns null', async () => {
      const mockRpc = createMockRpc();
      mockRpc.getAccountInfo = vi.fn().mockReturnValue({
        send: vi.fn().mockResolvedValue({ value: null }),
      });
      const engine = new Engine(mockRpc as any);
      engine.rootAccount = 'RootAccount11111111111111111111111' as Address;

      await expect(engine.updateRoot()).rejects.toThrow('Root Account: GetAccountInfo Failed');
    });
  });

  describe('updateInstrData', () => {
    it('throws when instrument not found', async () => {
      const { engine } = await setupEngineWithClient();
      vi.mocked(engine.updateInstrData).mockRestore();

      await expect(engine.updateInstrData({ instrId: 999 })).rejects.toThrow('Instrument not found');
    });
  });
});
