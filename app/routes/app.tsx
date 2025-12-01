import type {HeadersFunction, LoaderFunctionArgs} from "react-router";
import {Outlet, useLoaderData, useRouteError} from "react-router";
import {boundary} from "@shopify/shopify-app-react-router/server";
import {AppProvider} from "@shopify/shopify-app-react-router/react";
import {authenticate} from "../shopify.server";
import {
	Suspense,
	useEffect
} from "react";
import {useTranslation} from "react-i18next";
import {AvailableLanguages} from "../lib/i18n/i18n";
import {useAppBridge} from "@shopify/app-bridge-react";

export const loader = async ({request}: LoaderFunctionArgs) => {
	await authenticate.admin(request);

	// eslint-disable-next-line no-undef
	return {apiKey: process.env.SHOPIFY_API_KEY || ""};
};

export default function App() {
	const {apiKey} = useLoaderData<typeof loader>();
	const appBridge = useAppBridge();
	const {i18n} = useTranslation();

	useEffect(() => {
		const lang = appBridge.config.locale;
		i18n.changeLanguage(lang || AvailableLanguages.en);
	}, []);

	return (
		<AppProvider embedded apiKey={apiKey}>
			<Suspense fallback={<s-spinner size="large-100"/>}>
				<AppContent/>
			</Suspense>
		</AppProvider>
	);
}

function AppContent() {
	const {t} = useTranslation();

	return (
		<>
			<s-app-nav>
				<s-link href="/app/add-a-gokart">{t('Navigation.add-a-gokart-crumb')}</s-link>
				<s-link href="/app/see-all-gokarts">{t('Navigation.see-all-gokarts-crumb')}</s-link>
				<s-link href="/app/add-a-ride">{t('Navigation.add-a-ride-crumb')}</s-link>
				<s-link href="/app/see-all-rides">{t('Navigation.see-all-rides-crumb')}</s-link>
			</s-app-nav>
			<Outlet/>
		</>
	);
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
	return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
	return boundary.headers(headersArgs);
};
