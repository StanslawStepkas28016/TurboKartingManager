import {useTranslation} from "react-i18next";

export default function Index() {
	const {t} = useTranslation();
	
	return (
		<s-page heading={t("Navigation.index")}>
			<s-section heading={t("Shared.instructions")}>
				{t("Index.info")}
			</s-section>
			<s-banner heading={t("Index.usage")} tone="info" dismissible>
				{t("Index.details-pt-1")} <b>{t("Navigation.add-a-gokart-crumb")}</b>.
				<br/>
				<br/>
				{t("Index.details-pt-2")} <b>{t("Navigation.see-all-gokarts-crumb")}</b>.
				<br/>
				<br/>
				{t("Index.details-pt-3")} <b>{t("Navigation.add-a-ride-crumb")}</b>.
				<br/>
				<br/>
				{t("Index.details-pt-4")} <b>{t("Navigation.see-all-rides-crumb")}</b>.
			</s-banner>
			<s-banner heading={t("Shared.important")}  tone="warning" dismissible>
				{t("Index.details-pt-5")} <b>{t("SeeAllRides.waiting-for-finish-status")}</b>. {t("Index.details-pt-6")} <b>{t("Navigation.see-all-rides-crumb")}</b>.
			</s-banner>
		</s-page>
	);
}
