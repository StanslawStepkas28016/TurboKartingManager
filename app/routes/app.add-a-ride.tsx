import {useTranslation} from "react-i18next";
import {
	ActionFunction,
	Form,
	LoaderFunctionArgs,
	useActionData,
	useFetcher,
	useLoaderData,
	useNavigate
} from "react-router";
import {useEffect, useState} from "react";
import {axiosInstance} from "../lib/axios";
import {ActionData, NonRidingGokartsNonPaged} from "../types/types";

export const action: ActionFunction = async ({request}) => {
	// Extract the session token from shopify's frontend to shopify's backend (implicitly added to each requests from React's client to backend).
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	// Extract the form data from the request.
	const formData = await request.formData();

	console.log(formData, "***REMOVED***");

	// Validate required fields
	const idGokart = formData.get("idGokart");
	const rideTime = formData.get("rideTime");
	const horsePowerPerRide = formData.get("horsePowerPerRide");
	const employeeNote = formData.get("employeeNote");

	if (!idGokart || !horsePowerPerRide || !employeeNote) {
		return {
			success: false,
			error: "AddAGokart.error-all-fields-required"
		} as ActionData;
	}

	try {
		await axiosInstance.post(`rides/${idGokart}`, {
				rideTime: rideTime,
				horsePowerPerRide: horsePowerPerRide,
				employeeNote: employeeNote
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

export const loader = async ({request}: LoaderFunctionArgs) => {
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	try {
		const response = await axiosInstance
			.get("rides/non-riding", {
				headers: {
					'Authorization': `Bearer ${sessionToken}`,
				}
			});

		return response.data as NonRidingGokartsNonPaged;
	} catch (e) {
		console.error(e);
		return {
			nonRidingGokarts: [],
		} as NonRidingGokartsNonPaged;
	}
}

export default function AddARidePage() {
	const {t} = useTranslation();

	/* Form related. */
	const fetcher = useFetcher<typeof loader>();
	const data = useLoaderData<typeof loader>();
	const actionData = useActionData<ActionData>();
	const navigate = useNavigate();
	const [selectedGokartHorsePower, setSelectedGokartHorsePower] = useState(0);

	useEffect(() => {
		if (actionData?.success) {
			const timer = setTimeout(() => {
				navigate("/app/see-all-rides");
			}, 2000);

			return () => clearTimeout(timer);
		}
	}, [actionData, navigate]);

	return (<s-page heading={t("Navigation.add-a-ride-crumb")}>
		<s-section heading={t("Shared.instructions")}>
			{t("AddARide.instructions")} <b>{t("Navigation.see-all-rides-crumb")}</b>.
		</s-section>

		{fetcher.state==="loading" ?
			(<s-banner>Loading</s-banner>)
			:(
				(data.nonRidingGokarts.length===0) ? (<s-banner heading={t("Shared.attention")}
																tone="warning">{t("AddARide.info-all-gokarts-are-riding")}</s-banner>):(
					<Form method="post">
						<s-stack gap="base large" alignItems="center" padding="small large-500 small large-500">
							<s-select
								name="idGokart"
								label={t("AddARide.id-gokart-label")}
								details={t("AddARide.id-gokart-details")}
								required
								onChange={(e) => {
									const selectedId = e.currentTarget.value;
									const selectedGokart = data.nonRidingGokarts.find(g => g.idGokart===selectedId);
									setSelectedGokartHorsePower(selectedGokart?.horsePower || 0);
								}}
							>
								{
									data?.nonRidingGokarts.map((item) => (
										<s-option key={item.idGokart} value={item.idGokart}>
											{t("SeeAllGokarts.gokart-number")}: {item.number} | {t("SeeAllGokarts.gokart-horsepower")}: {item.horsePower} | {t("SeeAllGokarts.gokart-mechanical-note")}: {item.mechanicalNote}
										</s-option>)
									)
								}
							</s-select>

							<s-select
								name="rideTime"
								label={t("AddARide.ride-time-label")}
								details={t("AddARide.ride-time-details")}
								required
							>
								<s-option value={"30"}>30 {t("AddARide.ride-time-mins")}</s-option>
								<s-option value={"60"}>60 {t("AddARide.ride-time-mins")}</s-option>
								<s-option value={"2"}>2 {t("AddARide.ride-time-mins-short")}</s-option>
							</s-select>

							<s-select
								name="horsePowerPerRide"
								label={t("AddARide.horse-power-per-ride-label")}
								details={t("AddARide.horse-power-per-ride-details")}
								required
							>
								{
									Array.from({length: selectedGokartHorsePower===0 ? data.nonRidingGokarts[0].horsePower:selectedGokartHorsePower}).map((_, index) => {
											const indexVal = index + 1;
											return (
												<s-option key={indexVal} value={String(indexVal)}>{indexVal}</s-option>);
										}
									)
								}
							</s-select>


							<s-text-area
								name="employeeNote"
								label={t("AddARide.employee-note-label")}
								placeholder={t("AddARide.employee-note-placeholder")}
								required
							/>

							<s-stack padding="small-100">
								<s-button variant="primary" type="submit">
									{t("Shared.submit-btn")}
								</s-button>
							</s-stack>
						</s-stack>

						<s-stack alignItems="center">
							{actionData?.success && (
								<s-banner tone="success" dismissible>
									{t("AddARide.success-adding-ride")}
								</s-banner>
							)}

							{actionData && !actionData.success && (
								<s-banner tone="critical" dismissible>
									{t(actionData.error)}
								</s-banner>
							)}
						</s-stack>
					</Form>
				)
			)
		}
	</s-page>);
}
