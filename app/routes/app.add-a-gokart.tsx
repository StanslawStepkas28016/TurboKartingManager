import {ActionFunction, Form, LoaderFunctionArgs, useActionData, useLoaderData, useNavigate} from "react-router";
import {axiosInstance} from "../lib/axios";
import {useEffect} from "react";
import {ActionData, GokartNumbersList} from "../types/types";
import {authenticate} from "../shopify.server";
import {useTranslation} from "react-i18next";

export const loader = async ({request}: LoaderFunctionArgs) => {
	await authenticate.admin(request);

	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	try {
		const response = await axiosInstance
			.get("gokarts/available", {
				headers: {
					'Authorization': `Bearer ${sessionToken}`
				}
			});

		return response.data as GokartNumbersList;
	} catch (e) {
		console.error(e);
		return {gokartNumbersList: []} as GokartNumbersList;
	}
};

export const action: ActionFunction = async ({request}) => {
	// Extract the session token from shopify's frontend to shopify's backend (implicitly added).
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	// Extract the form data from the request.
	const formData = await request.formData();

	// Validate required fields
	const number = formData.get("number");
	const horsePower = formData.get("horsePower");
	const rideTime = formData.get("rideTime");
	const additionalNote = formData.get("additionalNote");

	if (!number || !horsePower || !rideTime || !additionalNote) {
		return {
			success: false,
			error: "AddAGokart.error-all-fields-required"
		} as ActionData;
	}

	try {
		await axiosInstance.post("gokarts", {
				number: number,
				horsePower: horsePower,
				rideTime: rideTime,
				additionalNote: additionalNote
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

		console.log(error);
		
		let key = "AddAGokart.error-fallback";

		if (error.includes("already on track.")) {
			key = "AddAGokart.error-gokart-already-on-track"
		}

		if (error.includes("1 and 25.")) {
			key = "AddAGokart.error-gokart-horsepower"
		}

		return {
			success: false,
			error: key
		} as ActionData;
	}
};

export default function AdditionalPage() {
	const {t} = useTranslation();

	// For fetching available gokarts numbers.
	const data = useLoaderData<typeof loader>();

	// For adding a gokart.
	const actionData = useActionData<ActionData>();
	const navigate = useNavigate();

	useEffect(() => {
		if (actionData?.success) {
			const timer = setTimeout(() => {
				navigate("/app");
			}, 2000);

			return () => clearTimeout(timer);
		}
	}, [actionData, navigate]);

	return (
		<s-page heading={t("App.add-a-gokart-crumb")}>
			<s-section heading={t("Shared.instructions")}>
				{t("AddAGokart.instructions")} <b>{t("App.see-all-gokarts-crumb")}</b>.
			</s-section>

			<Form method="post">
				<s-stack gap="base large" alignItems="center" padding="small large-500 small large-500">
					{/* Displaying a select component only if there are available gokarts,s
					  * otherwise, the user must add a gokart with a specified number. */}
					{
						data.gokartNumbersList.length > 0 ? (
							<s-select
								name="number"
								label={t("AddAGokart.number-label")}
								details={t("AddAGokart.number-details-v1")}
								required
							>
								{data.gokartNumbersList?.map(n => (
									<s-option key={n} value={String(n)}>
										{n}
									</s-option>
								))}
							</s-select>
						):(
							<s-number-field
								name="number"
								label={t("AddAGokart.number-label")}
								details={t("AddAGokart.number-details-v2")}
								required
							/>
						)
					}

					<s-number-field
						name="horsePower"
						label={t("AddAGokart.horsepower-label")}
						details={t("AddAGokart.horsepower-details")}
						required
						defaultValue="1"
					/>

					<s-select
						name="rideTime"
						label={t("AddAGokart.ride-time-label")}
						details={t("AddAGokart.ride-time-details")}
						required
					>
						<s-option value="30">30 {t("AddAGokart.ride-time-mins")}</s-option>
						<s-option value="60">60 {t("AddAGokart.ride-time-mins")}</s-option>
					</s-select>

					<s-text-area
						name="additionalNote"
						label={t("AddAGokart.additional-note-label")}
						required
					/>

					<s-stack padding="small-100">
						<s-button variant="primary" type="submit">
							{t("AddAGokart.submit-btn")}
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
