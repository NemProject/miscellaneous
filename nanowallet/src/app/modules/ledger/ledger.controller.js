import nem from 'nem-sdk';
const TransportNodeHid = window['TransportNodeHid'] && window['TransportNodeHid'].default;
import NemH from "../../modules/ledger/hw-app-nem";
const SUPPORT_VERSION = {
    LEDGER_MAJOR_VERSION: 0,
    LEDGER_MINOR_VERSION: 0,
    LEDGER_PATCH_VERSION: 4
}
class LedgerCtrl {

    /**
     * Initialize dependencies and properties
     *
     * @params {services} - Angular services to inject
     */
    constructor(AppConstants, $filter, $timeout, Alert, Login, Ledger) {
        'ngInject';

        //// Module dependencies region ////

        this._AppConstants = AppConstants;
        this._$filter = $filter;
        this._$timeout = $timeout;
        this._Alert = Alert;
        this._Login = Login;
        this._Ledger = Ledger;

        //// End dependencies region ////

        //// Module properties region ////

        /**
         * Default network
         *
         * @type {number}
         */
        this.network = this._AppConstants.defaultNetwork;

        /**
         * Available networks
         *
         * @type {object} - An object of objects
         */
        this.networks = nem.model.network.data;

        // Prevent user to click twice on send when already processing
        this.okPressed = false;

        //// End properties region ////
    }

    //// Module methods region ////

    /**
     * Change wallet network
     *
     * @param {number} id - The network id to use at wallet creation
     */
    changeNetwork(id) {
        if (id == nem.model.network.data.mijin.id && this._AppConstants.mijinDisabled) {
            this._Alert.mijinDisabled();
            // Reset network to default
            this.network = this._AppConstants.defaultNetwork;
            return;
        } else if (id == nem.model.network.data.mainnet.id && this._AppConstants.mainnetDisabled) {
            this._Alert.mainnetDisabled();
            // Reset network to default
            this.network = this._AppConstants.defaultNetwork;
            return;
        }
        // Set Network
        this.network = id;
    }

    /**
     * Pop-up alert handler
     */
    alertHandler(inputErrorCode) {
        if (inputErrorCode.message && inputErrorCode.message.includes("cannot open device with path")) {
            inputErrorCode = 3;
        }
        switch (inputErrorCode) {
            case 'NoDevice':
                this._Alert.ledgerDeviceNotFound();
                break;
            case 21781: // 0x5515: device locked (newer firmware)
                this._Alert.ledgerDeviceLocked();
                break;
            case 26628:
            case 27904: // 0x6d00: app not open (older firmware)
            case 27906: // 0x6d02: app not open (dashboard, newer firmware)
                this._Alert.ledgerNotOpenApp();
                break;
            case 27264:
                this._Alert.ledgerNotUsingCorrectApp();
                break;
            case 27013:
                this._Alert.ledgerLoginCancelByUser();
                break;
            case 26368:
                this._Alert.ledgerNotOpenApp(false);
                break;
            case 2:
                this._Alert.ledgerNotSupportApp();
                break;
            case 3:
                this._Alert.ledgerConnectedOtherApp();
                break;
            default:
                this._Alert.createWalletFailed(inputErrorCode);
                break;
        }
    }

    /**
     * Login with LEDGER
     */
    login() {
        this.okPressed = true;
        this._Ledger.getAppVersion().then(checkVersion => {
            if (checkVersion === 1) {
                alert(this._$filter('translate')('LEDGER_NANO_CHECK_DEVICE'));
                this._$timeout(() => {
                    this._Alert.ledgerFollowInstruction();
                });
                this._Ledger.createWallet(this.network)
                    .then(wallet => {
                        this._Login.login({}, wallet);
                        this.okPressed = false;
                    })
                    .catch(error => {
                        this._$timeout(() => {
                            this.alertHandler(error);
                        });
                        this.okPressed = false;
                    });
            } else {
                this._$timeout(() => {
                    this.alertHandler(checkVersion);
                });
                this.okPressed = false;
            }
        })
        .catch(error => {
            this._$timeout(() => {
                this.alertHandler(error);
            });
            this.okPressed = false;
        });
    }
    //// End methods region ////
}

export default LedgerCtrl;
