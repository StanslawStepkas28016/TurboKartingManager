import {ActionFunction, Form, useActionData, useNavigate} from "react-router";
import {axiosInstance} from "../lib/axios";
import {useEffect} from "react";
import {ActionData} from "../types/types";
import {useTranslation} from "react-i18next";

export const action: ActionFunction = async ({request}) => {
	// Extract the session token from shopify's frontend to shopify's backend (implicitly added to each requests from React's client to backend).
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	// Extract the form data from the request.
	const formData = await request.formData();

	// Validate required fields
	const number = formData.get("number");
	const horsePower = formData.get("horsePower");
	const mechanicalNote = formData.get("mechanicalNote");

	if (!number || !horsePower || !mechanicalNote) {
		return {
			success: false,
			error: "AddAGokart.error-all-fields-required"
		} as ActionData;
	}

	try {
		await axiosInstance.post("gokarts", {
				number: number,
				horsePower: horsePower,
				mechanicalNote: mechanicalNote
			},
			{
				headers: {
					'Authorization': `Bearer ${sessionToken}`,
				}
			}
		);
		return {
			success: true,
			message: "AddAGokart.success-adding-gokart"
		} as ActionData;
	} catch (e: any) {
		const error = e.response.data.ExceptionMessage || "Failed to add gokart.";

		let key = "AddAGokart.error-fallback";

		if (error.includes("already exists")) {
			key = "AddAGokart.error-gokart-number-taken"
		}

		return {
			success: false,
			error: key
		} as ActionData;
	}
};

export default function AddAGokartPage() {
	const {t} = useTranslation();

	/* Form related. */
	const actionData = useActionData<ActionData>();
	const navigate = useNavigate();

	useEffect(() => {
		if (actionData?.success) {
			const timer = setTimeout(() => {
				navigate("/app/see-all-gokarts");
			}, 2000);

			return () => clearTimeout(timer);
		}
	}, [actionData, navigate]);

	return (
		<s-page heading={t("Navigation.add-a-gokart-crumb")}>
			<s-section heading={t("Shared.instructions")}>
				{t("AddAGokart.instructions")} <b>{t("Navigation.see-all-rides-crumb")}</b>.
			</s-section>

			<Form method="post">
				<s-stack gap="base large" alignItems="center" padding="small large-500 small large-500">
					<s-number-field
						name="number"
						label={t("AddAGokart.number-label")}
						details={t("AddAGokart.number-details-v1")}
						required
					/>

					<s-select
						name="horsePower"
						label={t("AddAGokart.horsepower-label")}
						details={t("AddAGokart.horsepower-details")}
						required
					>
						{
							Array.from({length: 25}).map((it, index) => {
									const indexVal = index + 1;
									return (<s-option key={indexVal} value={String(indexVal)}>{indexVal}</s-option>);
								}
							)
						}
					</s-select>

					<s-text-area
						name="mechanicalNote"
						label={t("AddAGokart.mechanical-note-label")}
						placeholder={t("AddAGokart.mechanical-note-placeholder")}
						required
					/>

					<s-stack padding="small-100">
						<s-button variant="primary" type="submit">
							{t("Shared.submit-btn")}
						</s-button>
					</s-stack>
				</s-stack>

			</Form>

			<s-stack alignItems="center">
				{actionData?.success && (
					<s-banner tone="success" dismissible>
						{t("AddAGokart.success-adding-gokart")}
					</s-banner>
				)}

				{actionData && !actionData.success && (
					<s-banner tone="critical" dismissible>
						{t(actionData.error)}
					</s-banner>
				)}
			</s-stack>
		</s-page>
	);
}
