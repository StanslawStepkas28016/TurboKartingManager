import {useTranslation} from "react-i18next";
import {
	ActionFunction, Form,
	HeadersFunction,
	LoaderFunctionArgs, useActionData,
	useFetcher,
	useLoaderData,
	useNavigate,
	useSearchParams
} from "react-router";
import {axiosInstance} from "../lib/axios";
import {ActionData, RideDto, RidesPaged, RideStatusName} from "../types/types";
import {useEffect, useMemo, useRef, useState} from "react";
import {boundary} from "@shopify/shopify-app-react-router/server";
import {format} from 'date-fns';
import {pl} from "date-fns/locale/pl";
import {useAppBridge} from "@shopify/app-bridge-react";
import {AvailableLanguages} from "../lib/i18n/i18n";
import {enUS} from "date-fns/locale";

const defaultPageSize = "5";

export const loader = async ({request}: LoaderFunctionArgs) => {
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	const url = new URL(request.url);
	const page = parseInt(url.searchParams.get("page") || "1");
	const pageSize = parseInt(url.searchParams.get("pageSize") || defaultPageSize);
	const rideStatusNameFilterTerm = String(url.searchParams.get("rideStatusNameFilterTerm") || "");
	const searchTerm = String(url.searchParams.get("searchTerm") || "");

	try {
		const response = await axiosInstance
			.get("rides/dashboard", {
				params: {
					page: page,
					pageSize: pageSize,
					rideStatusNameFilterTerm: rideStatusNameFilterTerm,
					searchTerm: searchTerm
				},
				headers: {
					'Authorization': `Bearer ${sessionToken}`,
				}
			});

		return response.data as RidesPaged;
	} catch (e) {
		console.error(e);
		return {
			items: [],
			page: 0,
			pageSize: 0,
			hasPreviousPage: false,
			hasNextPage: false,
			totalCount: -1
		} as RidesPaged;
	}
};

export const action: ActionFunction = async ({request}) => {
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	const formData = await request.formData();
	const idRide = formData.get("idRide") || "";
	const employeeNoteToSet = formData.get("employeeNoteToSet") || "";
	const statusToSet = formData.get("statusToSet") || "";

	try {
		const response = await axiosInstance
			.post(`rides/data/${idRide}`, {
					employeeNoteToSet: employeeNoteToSet,
					statusToSet: statusToSet
				},
				{
					headers: {
						'Authorization': `Bearer ${sessionToken}`,
					}
				}
			);
		return {
			success: true,
			message: response.data.message
		} as ActionData;
	} catch (e) {
		return {
			success: false,
			error: "SeeAllRides.error-changing-data-fallback"
		} as ActionData;
	}
};

export default function SeeAllRidesPage() {
	const {t} = useTranslation();

	/* Table related. */
	const fetcher = useFetcher<typeof loader>();
	const data = useLoaderData<typeof loader>();
	const [searchParams, setSearchParams] = useSearchParams();

	const updateSearchParams = (updates: Record<string, string>) => {
		const newParams: Record<string, string> = {
			page: searchParams.get("page") || "1",
			pageSize: searchParams.get("pageSize") || defaultPageSize,
			rideStatusNameFilterTerm: searchParams.get("rideStatusNameFilterTerm") || "",
			searchTerm: searchParams.get("searchTerm") || "",
			...updates
		};
		setSearchParams(newParams);
	};

	const handleNextPage = () => {
		updateSearchParams({page: String(data.page + 1)});
	}

	const handlePreviousPage = () => {
		updateSearchParams({page: String(data.page - 1)});
	}

	const debounceAndSearch = useMemo(() => {
		let timeoutId: NodeJS.Timeout;

		// @ts-ignore
		return (event) => {
			const searchTerm = event.currentTarget.value;

			clearTimeout(timeoutId);

			timeoutId = setTimeout(() => {
				updateSearchParams({
					page: "1",
					searchTerm: searchTerm
				});
			}, 500);
		}
	}, []);

	// @ts-ignore
	const handleSortChange = (event) => {
		updateSearchParams({
			page: String(data.page),
			rideStatusNameFilterTerm: event.currentTarget?.values || ""
		});
	}

	/* Date transformation related for table. */
	const appBridge = useAppBridge();
	const [localeForDates, setLocaleForDates] = useState("");

	useEffect(() => {
		const lang = appBridge.config.locale;
		setLocaleForDates(lang || AvailableLanguages.en);
	}, []);

	/* Modal form related. */
	const [nonDirtyFormError, setNonDirtyFormError] = useState("");
	const actionData = useActionData<ActionData>();
	const navigate = useNavigate();
	const modalRefs = useRef<Map<string, any>>(new Map());

	/* Changing ride data related. */
	const handleChangeRideData = async (e: React.FormEvent<HTMLFormElement>, item: RideDto) => {
		setNonDirtyFormError("");
		const form = e.currentTarget;
		const formData = new FormData(form);

		const employeeNoteToSet = String(formData.get("employeeNoteToSet") || "");

		if (employeeNoteToSet===item.employeeNote) {
			e.preventDefault();
			setNonDirtyFormError(t("SeeAllRides.error-not-dirty-form"));
			return;
		}
	}

	useEffect(() => {
		if (actionData?.success) {
			modalRefs.current.forEach((ref) => {
				ref.hideOverlay();
				setNonDirtyFormError("");
			});
		}
	}, [actionData]);

	/* Ending ride modal related. */
	const handleEndRide = async (idRide: string) => {
		await fetcher.submit(
			{idRide, statusToSet: "Finished"},
			{method: "post"}
		);
	}

	return (
		<s-page heading={t("Navigation.see-all-rides-crumb")}>
			<s-section heading={t("Shared.instructions")}>
				{t("SeeAllRides.instructions")}
			</s-section>


			{
				(data.totalCount===(-1)) ? (
					<s-banner heading={t("Shared.server-error")} tone="critical">{t("Shared.server-error")}</s-banner>
				):(
					<s-table
						paginate={true}
						hasNextPage={data.hasNextPage}
						hasPreviousPage={data.hasPreviousPage}
						onNextPage={handleNextPage}
						onPreviousPage={handlePreviousPage}
						loading={fetcher.state==="loading"}
						variant="auto"
					>
						<s-grid slot="filters" gap="small-200" gridTemplateColumns="1fr auto auto">
							<s-text-field
								placeholder={t("SeeAllRides.search")}
								minLength={3}
								maxLength={50}
								icon="search"
								value={searchParams.get("searchTerm") || ""}
								onInput={debounceAndSearch}
							/>
							<s-button
								icon="sort"
								variant="secondary"
								accessibilityLabel="Sort"
								interestFor="sort-tooltip"
								commandFor="sort-actions"
							/>
							<s-tooltip id="sort-tooltip">
								<s-text>{t("SeeAllRides.sort-by")}</s-text>
							</s-tooltip>
							<s-button
								icon="refresh"
								variant="secondary"
								accessibilityLabel="Refresh"
								interestFor="refresh-tooltip"
								onClick={async () => {
									const currentParams = new URLSearchParams({
										page: searchParams.get("page") || "1",
										pageSize: searchParams.get("pageSize") || defaultPageSize,
										searchTerm: searchParams.get("searchTerm") || ""
									});
									await fetcher.load(`?${currentParams.toString()}`);
								}}
							/>
							<s-tooltip id="refresh-tooltip">
								<s-text>{t("SeeAllRides.refresh")}</s-text>
							</s-tooltip>
							<s-popover id="sort-actions">
								<s-stack gap="none">
									<s-box padding="small">
										<s-choice-list
											label={t("SeeAllRides.sort-by")}
											name="Sort by"
											onChange={handleSortChange}
										>
											<s-choice
												selected
												value={RideStatusName.InProgress}
											>
												{t("SeeAllRides.in-progress-status")}
											</s-choice>
											<s-choice
												value={RideStatusName.WaitingForFinish}
											>
												{t("SeeAllRides.waiting-for-finish-status")}
											</s-choice>
											<s-choice
												value={RideStatusName.Finished}
											>
												{t("SeeAllRides.finished-status")}
											</s-choice>
										</s-choice-list>
									</s-box>
								</s-stack>
							</s-popover>
						</s-grid>

						<s-table-header-row>
							<s-table-header>{t("SeeAllGokarts.gokart-number")}</s-table-header>
							<s-table-header>{t("SeeAllRides.ride-horse-power-per-ride")}</s-table-header>
							<s-table-header>{t("AddARide.ride-time-label")}</s-table-header>
							<s-table-header>{t("SeeAllRides.ride-start-time")}</s-table-header>
							<s-table-header>{t("SeeAllRides.ride-status")}</s-table-header>
							<s-table-header>{t("SeeAllRides.employee-note")}</s-table-header>
							<s-table-header>{t("SeeAllGokarts.gokart-action")}</s-table-header>
						</s-table-header-row>
						<s-table-body>
							{data.items.map(item => (
								<s-table-row key={item.idRide}>
									<s-table-cell>{item.number}</s-table-cell>
									<s-table-cell>{item.horsePowerPerRide}</s-table-cell>
									<s-table-cell>{item.rideTime} {item.rideTime===2 ? t("AddARide.ride-time-mins-short"):t("AddARide.ride-time-mins")}</s-table-cell>
									<s-table-cell>
										{format(new Date(item.rideStartTime), 'PPp',
											{locale: localeForDates===AvailableLanguages.en ? enUS:pl})}
									</s-table-cell>
									<s-table-cell>
										{
											(() => {
												if (item.calculatedRideStatus===RideStatusName.InProgress)
													return <s-badge
														tone="success">{t("SeeAllRides.in-progress-status")}</s-badge>
												if (item.calculatedRideStatus===RideStatusName.WaitingForFinish)
													return <s-badge
														tone="warning">{t("SeeAllRides.waiting-for-finish-status")}</s-badge>
												if (item.calculatedRideStatus===RideStatusName.Finished)
													return <s-badge
														tone="critical">{t("SeeAllRides.finished-status")}</s-badge>
											})()
										}
									</s-table-cell>
									<s-table-cell>{item.employeeNote}</s-table-cell>
									<s-table-cell>
										<s-button
											icon="edit"
											disabled={item.calculatedRideStatus===(RideStatusName.Finished)}
											commandFor={`change-ride-data-modal-${item.idRide}`}
										/>

										<s-modal
											onHide={() => {
												navigate(location.pathname);
												setNonDirtyFormError("");
											}}
											id={`change-ride-data-modal-${item.idRide}`}
											heading={t("SeeAllRides.change-ride-data-modal-heading")}
											ref={(el) => {
												if (el) modalRefs.current.set(item.idRide, el);
											}}
										>
											<s-stack gap="base" alignItems="center">
												<Form
													method="post"
													onSubmit={(e) => handleChangeRideData(e, item)}
												>
													<s-stack
														gap="base large"
														alignItems="center"
														padding="small large-500 small large-500"
													>
														<s-text>
															{t("SeeAllRides.change-ride-data-info")}
														</s-text>

														<input type="hidden" name="idRide" value={item.idRide}/>

														<s-text-area
															name="employeeNoteToSet"
															label={t("SeeAllRides.current-employee-note")}
															value={item.employeeNote}
															required
														/>

														<s-button
															variant="primary"
															type="submit"
														>
															{t("Shared.submit-btn")}
														</s-button>

														<s-stack alignItems="center">
															{actionData && !actionData.success && (
																<s-banner tone="critical">
																	{t(actionData.error)}
																</s-banner>
															)}
															{nonDirtyFormError && (
																<s-banner tone="critical">
																	{nonDirtyFormError}
																</s-banner>
															)}
														</s-stack>
													</s-stack>
												</Form>
											</s-stack>
										</s-modal>

										<s-button
											icon="stop-circle"
											disabled={item.calculatedRideStatus===(RideStatusName.Finished)}
											commandFor={`stop-modal-${item.idRide}`}
										/>
										<s-modal
											id={`stop-modal-${item.idRide}`}
											heading={t("Shared.attention")}
										>
											<s-paragraph>
												{t("SeeAllRides.stop-ride-modal-description")}
											</s-paragraph>

											<s-button
												slot="secondary-actions"
												commandFor={`stop-modal-${item.idRide}`}
												command="--hide"
											>
												{t("Shared.cancel")}

											</s-button>
											<s-button
												slot="primary-action"
												variant="primary"
												commandFor={`stop-modal-${item.idRide}`}
												command="--hide"
												onClick={async () => await handleEndRide(item.idRide)}
											>
												{t("Shared.save")}
											</s-button>
										</s-modal>
									</s-table-cell>
								</s-table-row>
							))}
						</s-table-body>
					</s-table>
				)
			}

			{
				data.totalCount===0 && (
					<s-box paddingBlockStart="large">
						<s-banner heading={t("Shared.information")} tone="info" dismissible>
							{t("SeeAllGokarts.information-pt-1")} <b>{t("SeeAllGokarts.information-pt-2")}</b>.
						</s-banner>
					</s-box>
				)
			}
		</s-page>
	);
}

export const headers: HeadersFunction = (headersArgs) => {
	return boundary.headers(headersArgs);
};
