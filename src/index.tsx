import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppNavigation } from './components/AppNavigation.tsx';
import { Layout } from './components/Layout.tsx';
import { AllForms } from './Forms/AllForms.tsx';
import { Builder } from './Forms/Builder/Builder.tsx';
import { ChangeEmail } from './Forms/ChangeEmail.tsx';
import { ChangeEmailWithPassword } from './Forms/ChangeEmailWithPassword.tsx';
import { ChangePassword } from './Forms/ChangePassword.tsx';
import { CheckoutForm } from './Forms/CheckoutForm.tsx';
import { CreditCard } from './Forms/CreditCard.tsx';
import { CreditCardFrameField, CreditCardFrames } from './Forms/CreditCardFrames.tsx';
import { CustomLogin } from './Forms/CustomLogin.tsx';
import { CustomLoginTwoFields } from './Forms/CustomLoginTwoFields.tsx';
import { ForgotPassword } from './Forms/ForgotPassword.tsx';
import { Frames } from './Forms/Frames.tsx';
import { HiddenSecondStepLogin } from './Forms/HiddenSecondStepLogin.tsx';
import { Login } from './Forms/Login/Login.tsx';
import { LoginSuccessPage } from './Forms/Login/LoginSuccessPage.tsx';
import { LoginWithReadOnlyFields } from './Forms/Login/LoginWithReadOnlyFields.tsx';
import { LoginPhone } from './Forms/LoginPhone.tsx';
import { LoginRegister } from './Forms/LoginRegister.tsx';
import { LoginSixFieldsTotp } from './Forms/LoginSixFieldsTotp.tsx';
import { LoginTotp } from './Forms/LoginTotp.tsx';
import { ModalLogin } from './Forms/ModalLogin.tsx';
import { Narrow } from './Forms/Narrow.tsx';
import { OneTimePassword } from './Forms/OneTimePassword.tsx';
import { Other } from './Forms/Other.tsx';
import { FeatureDetection } from './Forms/Passkeys/FeatureDetection';
import { Passkeys } from './Forms/Passkeys/Passkeys';
import { PasskeysLayout } from './Forms/Passkeys/PasskeysLayout';
import { RelatedOriginsValidator } from './Forms/Passkeys/RelatedOriginsValidator';
import { ResponseDecoder } from './Forms/Passkeys/ResponseDecoder';
import { PersonalInfo } from './Forms/PersonalInfo.tsx';
import { PersonalInfoCompoundNames } from './Forms/PersonalInfoCompoundNames.tsx';
import { PersonalInfoPhone } from './Forms/PersonalInfoPhone.tsx';
import { PersonalInfoSelects } from './Forms/PersonalInfoSelects.tsx';
import { Register } from './Forms/Register.tsx';
import { SecondStepLogin } from './Forms/SecondStepLogin.tsx';
import { SecondStepLoginTotp } from './Forms/SecondStepLoginTotp.tsx';
import { ShadowDom } from './Forms/ShadowDom.tsx';
import { SingleButtonLogin } from './Forms/SingleButtonLogin.tsx';
import { Subscribe } from './Forms/Subscribe.tsx';
import { ThreeStepLoginTotp } from './Forms/ThreeStepLoginTotp.tsx';
import { TOTP } from './Forms/TOTP.tsx';
import { TOTPOneField } from './Forms/TOTPOneField.tsx';
import { TotpSetup } from './Forms/TotpSetup.tsx';
import { TwoLogin } from './Forms/TwoLogin.tsx';
import { DirectionProvider } from './utils/DirectionProvider.tsx';
import { ThemeProvider } from './utils/ThemeProvider.tsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <DirectionProvider>
        <HashRouter>
          <AppNavigation />
          <Layout>
            <Routes>
              <Route path="/" element={<AllForms />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgotPassword" element={<ForgotPassword />} />
              <Route path="/changePassword" element={<ChangePassword />} />
              <Route path="/identity" element={<PersonalInfo />} />
              <Route path="/creditCard" element={<CreditCard />} />
              <Route path="/creditCardFrames" element={<CreditCardFrames />} />
              <Route path="/creditCardFrameField" element={<CreditCardFrameField />} />
              <Route path="/changeEmail" element={<ChangeEmail />} />
              <Route path="/other" element={<Other />} />
              <Route path="/narrow" element={<Narrow />} />
              <Route path="/frames" element={<Frames />} />
              <Route path="/shadowDom" element={<ShadowDom />} />
              <Route path="/subscribe" element={<Subscribe />} />
              <Route path="/mfa" element={<OneTimePassword />} />
              <Route path="/totp" element={<TOTP />} />
              <Route path="/totpSetup" element={<TotpSetup />} />
              <Route path="/totpOneField" element={<TOTPOneField />} />
              <Route path="/loginRegister" element={<LoginRegister />} />
              <Route path="/builder" element={<Builder />} />
              <Route path="/customLogin" element={<CustomLogin />} />
              <Route path="/customLoginTwoFields" element={<CustomLoginTwoFields />} />
              <Route path="/singleButtonLogin" element={<SingleButtonLogin />} />
              <Route path="/twoButtonsLogin" element={<SingleButtonLogin hasSecondButton />} />
              <Route path="/identitySelects" element={<PersonalInfoSelects />} />
              <Route path="/secondStepLogin" element={<SecondStepLogin />} />
              <Route path="/hiddenSecondStepLogin" element={<HiddenSecondStepLogin />} />
              <Route path="/twoLogin" element={<TwoLogin />} />
              <Route path="/modalLogin" element={<ModalLogin />} />
              <Route path="/identityPhone" element={<PersonalInfoPhone />} />
              <Route path="/identityCompoundNames" element={<PersonalInfoCompoundNames />} />
              <Route path="/loginPhone" element={<LoginPhone />} />
              <Route path="/checkoutForm" element={<CheckoutForm />} />
              <Route path="/changeEmailWithPassword" element={<ChangeEmailWithPassword />} />
              <Route path="/loginTotp" element={<LoginTotp />} />
              <Route path="/secondStepLoginTotp" element={<SecondStepLoginTotp />} />
              <Route path="/threeStepLoginTotp" element={<ThreeStepLoginTotp />} />
              <Route path="/loginSixFieldsTotp" element={<LoginSixFieldsTotp />} />
              <Route path="/loginSuccess" element={<LoginSuccessPage />} />
              <Route path="/passkeys" element={<PasskeysLayout />}>
                <Route index element={<Passkeys />} />
                <Route path="features" element={<FeatureDetection />} />
                <Route path="decoder" element={<ResponseDecoder />} />
                <Route path="related-origins" element={<RelatedOriginsValidator />} />
              </Route>
              <Route path="/loginWithReadOnlyFields" element={<LoginWithReadOnlyFields />} />
              <Route path="*" element={<AllForms />} />
            </Routes>
          </Layout>
        </HashRouter>
      </DirectionProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
