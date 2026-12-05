import { fail } from "assert";

describe("Ledger service", function() {

  let LedgerService;
  let AlertService;

  beforeEach(function() {
     angular.mock.module('app');
  });

  beforeEach(angular.mock.inject(function(_Ledger_, _Alert_) {
    LedgerService = _Ledger_;
    AlertService = _Alert_;
  }));

  it ("Has right bip44 path for testnet NetWork", function() {
    // GIVEN
    let expectedResult = "m/44'/1'/0'/0'/0'";

    // WHEN
    let result = LedgerService.bip44(-104, 0);

    // THEN
    expect(expectedResult).toBe(result);
  });

  it ("Has right bip44 path for main NetWork", function() {
    // GIVEN
    let expectedResult = "m/44'/43'/0'/0'/0'";

    // WHEN
    let result = LedgerService.bip44(104, 0);

    // THEN
    expect(expectedResult).toBe(result);
  });

  it ("Can get account from ledger", async function(done) {
    // GIVEN
    let network = -104;
    let index = 0;
    let label = "Primary";
    spyOn(LedgerService, 'getAccount').and.returnValue(Promise.resolve('getAccount() result'));
    let expetedResult = 'getAccount() result';

    // WHEN
    let result = await LedgerService.createAccount(network, index, label)

    // THEN
    expect(LedgerService.getAccount).toHaveBeenCalledWith("m/44'/1'/0'/0'/0'", network, label);
    expect(result).toEqual(expetedResult);
    done();
  });

  it ("Can get wallet from ledger account", async function(done) {
    // GIVEN
    spyOn(LedgerService, 'createAccount').and.returnValue(Promise.resolve('account'));
    let expectedResult = ({
      "name": "LEDGER",
      "accounts": {
          "0": 'account'
      }
    })
    // WHEN
    let result = await LedgerService.createWallet('-109').catch(err => {
      fail('Error while creating wallet: ' + err);
    });
    // THEN
    expect(LedgerService.createAccount).toHaveBeenCalled();
    expect(result).toEqual(expectedResult);
    done();
  });

  it ("Can serialize transactions for account", async function(done) {
    // GIVEN
    let transaction = {
      type:257,
      version:-1744830463,
      timeStamp:130922553,
      deadline:130926153,
      recipient:"TA545ICAVNEUDFUBIHO3CEJBSVIZ7YYHFFX5LQPT",
      amount:1000000,
      fee:100000,
      message:{
        type:1,
        payload:"616263"
      },
      mosaics:null
    };
    let account = {
      brain:false,
      algo:"ledger",
      encrypted:"",
      iv:"",
      address:"TA545ICAVNEUDFUBIHO3CEJBSVIZ7YYHFFX5LQPT",
      label:"Primary",
      network:-104,
      child:"",
      hdKeypath:"44'/43'/152'/0'/0'",
      publicKey:"3e6e6cbac488b8a44bdf5abf27b9e1cc2a6f20d09d550a66b9b36f525ca222ee",
      $$hashKey:"object:141"
    };
    spyOn(window, 'alert');
    spyOn(LedgerService, 'signTransaction').and.returnValue(Promise.resolve({ signature: 'signature' }));
    spyOn(LedgerService, 'getAppVersion').and.returnValue(Promise.resolve(1));
    let expectedResult = { signature: 'signature' };

    // WHEN
    let result = await LedgerService.serialize(transaction, account).catch(err => {
      fail('Error while serializing transaction: ' + err);
    });

    // THEN
    expect(LedgerService.signTransaction).toHaveBeenCalled();
    expect(result).toEqual(expectedResult);
    done();
  });

  describe("alertHandler", function() {

    const NEM_APP = false;
    const SIGNING = true;
    const NOT_SIGNING = false;

    const assertAlert = (errorCode, isTxSigning, alertName, ...expectedArgs) => {
      // GIVEN
      spyOn(AlertService, alertName);

      // WHEN
      LedgerService.alertHandler(errorCode, NEM_APP, isTxSigning);

      // THEN
      if (expectedArgs.length)
        expect(AlertService[alertName]).toHaveBeenCalledWith(...expectedArgs);
      else
        expect(AlertService[alertName]).toHaveBeenCalled();
    };

    it ("Asks to unlock the device on 0x5515 (newer firmware)", function() {
      assertAlert(0x5515, SIGNING, 'ledgerDeviceLocked');
    });

    it ("Asks to unlock the device on 0x5515 outside signing", function() {
      assertAlert(0x5515, NOT_SIGNING, 'ledgerDeviceLocked');
    });

    it ("Asks to open the app on 0x6d02 (newer firmware)", function() {
      assertAlert(0x6d02, NOT_SIGNING, 'ledgerNotOpenApp', NEM_APP);
    });

    it ("Asks to open the app on 0x6d00 (older firmware)", function() {
      assertAlert(0x6d00, NOT_SIGNING, 'ledgerNotOpenApp', NEM_APP);
    });

    it ("Shows transaction refused on 0x6a80 while signing", function() {
      // GIVEN
      spyOn(AlertService, 'ledgerNotUsingCorrectApp');

      // WHEN + THEN
      assertAlert(0x6a80, SIGNING, 'ledgerTransactionRefused');
      expect(AlertService.ledgerNotUsingCorrectApp).not.toHaveBeenCalled();
    });

    it ("Shows not using the correct app on 0x6a80 outside signing", function() {
      // GIVEN
      spyOn(AlertService, 'ledgerTransactionRefused');

      // WHEN + THEN
      assertAlert(0x6a80, NOT_SIGNING, 'ledgerNotUsingCorrectApp', NEM_APP);
      expect(AlertService.ledgerTransactionRefused).not.toHaveBeenCalled();
    });

    it ("Shows the status text for an unmapped error while signing", function() {
      // GIVEN
      spyOn(AlertService, 'transactionError');

      // WHEN
      LedgerService.alertHandler(0x6e00, NEM_APP, SIGNING, 'CLA_NOT_SUPPORTED');

      // THEN
      expect(AlertService.transactionError).toHaveBeenCalledWith('CLA_NOT_SUPPORTED');
    });

    it ("Shows the error message for an unmapped error while signing without status text", function() {
      assertAlert(new Error('Unexpected failure'), SIGNING, 'transactionError', 'Unexpected failure');
    });

    it ("Shows the status code for an unmapped error while signing without status text or message", function() {
      assertAlert(0x6e00, SIGNING, 'transactionError', 0x6e00);
    });
  });
});
