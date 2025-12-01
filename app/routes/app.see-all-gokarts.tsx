import {
	ActionFunction, Form,
	HeadersFunction,
	LoaderFunctionArgs, useActionData, useFetcher,
	useLoaderData, useNavigate,
	useSearchParams
} from "react-router";
import {boundary} from "@shopify/shopify-app-react-router/server";
import {axiosInstance} from "../lib/axios";
import {ActionData, GokartStatusNames, GokartsPaged, GokartDto} from "../types/types";
import {useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";

const defaultPageSize = "5";

export const loader = async ({request}: LoaderFunctionArgs) => {
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	const url = new URL(request.url);
	const page = parseInt(url.searchParams.get("page") || "1");
	const pageSize = parseInt(url.searchParams.get("pageSize") || defaultPageSize);
	const gokartStatusNameFilterTerm = String(url.searchParams.get("gokartStatusNameFilterTerm") || "");
	const searchTerm = String(url.searchParams.get("searchTerm") || "");

	try {
		const response = await axiosInstance
			.get("gokarts/dashboard", {
				params: {
					page: page,
					pageSize: pageSize,
					gokartStatusNameFilterTerm: gokartStatusNameFilterTerm,
					searchTerm: searchTerm
				},
				headers: {
					'Authorization': `Bearer ${sessionToken}`,
				}
			});

		return response.data as GokartsPaged;
	} catch (e) {
		console.error(e);
		return {
			items: [],
			page: 0,
			pageSize: 0,
			hasPreviousPage: false,
			hasNextPage: false,
			totalCount: -1
		} as GokartsPaged;
	}
};

export const action: ActionFunction = async ({request}) => {
	const authHeader = request.headers.get("Authorization");
	const sessionToken = authHeader?.replace("Bearer ", "");

	// Extract the idGokart from submitted useFetcher form data.
	const formData = await request.formData();
	const idGokart = formData.get("idGokart");
	const horsePowerToSet = formData.get("horsePowerToSet");
	const statusToSet = formData.get("statusToSet");
	const mechanicalNoteToSet = formData.get("mechanicalNoteToSet");

	try {
		const response = await axiosInstance
			.post(`gokarts/data/${idGokart}`, {
					horsePowerToSet: horsePowerToSet || "",
					statusToSet: statusToSet || "",
					mechanicalNoteToSet: mechanicalNoteToSet || ""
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
	} catch (e: any) {
		const error = e.response.data.ExceptionMessage || "";

		let key = "SeeAllGokarts.error-changing-data-fallback";

		if (error.includes("order to")) {
			key = "SeeAllGokarts.error-changing-data-modify";
		}

		return {
			success: false,
			error: key
		} as ActionData;
	}
};

export default function SeeAllGokartsPage() {
	const {t} = useTranslation();

	/* Table related. */
	const fetcher = useFetcher<typeof loader>();
	const data = useLoaderData<typeof loader>();
	const [searchParams, setSearchParams] = useSearchParams();

	const updateSearchParams = (updates: Record<string, string>) => {
		const newParams: Record<string, string> = {
			page: searchParams.get("page") || "1",
			pageSize: searchParams.get("pageSize") || defaultPageSize,
			gokartStatusNameFilterTerm: searchParams.get("gokartStatusNameFilterTerm") || "",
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
			gokartStatusNameFilterTerm: event.currentTarget?.values || ""
		});
	}

	/* Modal form related. */
	const [nonDirtyFormError, setNonDirtyFormError] = useState("");
	const actionData = useActionData<ActionData>();
	const modalRefs = useRef<Map<string, any>>(new Map());
	const navigate = useNavigate();

	useEffect(() => {
		if (actionData?.success) {
			modalRefs.current.forEach((ref) => {
				ref.hideOverlay();
				setNonDirtyFormError("");
			});
		}
	}, [actionData]);

	const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>, item: GokartDto) => {
		setNonDirtyFormError("");
		const form = e.currentTarget;
		const formData = new FormData(form);

		const horsePowerToSet = Number(formData.get("horsePowerToSet") || "");
		const statusToSet = formData.get("statusToSet") || "";
		const mechanicalNoteToSet = formData.get("mechanicalNoteToSet") || "";

		if (horsePowerToSet===item.horsePower
			&& statusToSet===item.gokartStatusName
			&& mechanicalNoteToSet===item.mechanicalNote) {
			e.preventDefault();
			setNonDirtyFormError(t("SeeAllGokarts.error-non-dirty-form"));
			return;
		}

		// Implicitly sending form data.
	}

	return (
		<s-page heading={t("Navigation.see-all-gokarts-crumb")}>
			<s-section heading={t("Shared.instructions")}>
				{t("SeeAllGokarts.instructions")} <b>{t("Navigation.add-a-ride-crumb")}</b>.
			</s-section>

			{
				(data.totalCount===(-1)) ? (
						<s-banner heading={t("Shared.server-error")} tone="critical">{t("Shared.server-error")}</s-banner>
					)
					:(
						<s-table
							paginate={true}
							hasNextPage={data.hasNextPage}
							hasPreviousPage={data.hasPreviousPage}
							onNextPage={handleNextPage}
							onPreviousPage={handlePreviousPage}
							loading={fetcher.state==="loading"}
							variant="auto"
						>
							<s-grid slot="filters" gap="small-200" gridTemplateColumns="1fr auto">
								<s-text-field
									placeholder={t("SeeAllGokarts.search")}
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
									<s-text>{t("SeeAllGokarts.sort-by")}</s-text>
								</s-tooltip>
								<s-popover id="sort-actions">
									<s-stack gap="none">
										<s-box padding="small">
											<s-choice-list
												label={t("SeeAllGokarts.sort-by")}
												name="Sort by"
												onChange={handleSortChange}
											>
												<s-choice
													selected
													value={GokartStatusNames.Available}
												>
													{t("SeeAllGokarts.gokart-status-available")}
												</s-choice>
												<s-choice
													value={GokartStatusNames.AtService}
												>
													{t("SeeAllGokarts.gokart-status-at-service")}
												</s-choice>
											</s-choice-list>
										</s-box>
									</s-stack>
								</s-popover>
							</s-grid>
							<s-table-header-row>
								<s-table-header>{t("SeeAllGokarts.gokart-number")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-horsepower")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-status")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-mechanical-note")}</s-table-header>
								<s-table-header>{t("SeeAllGokarts.gokart-action")}</s-table-header>
							</s-table-header-row>
							<s-table-body>
								{data.items.map(item => (
									<s-table-row key={item.idGokart}>
										<s-table-cell>{item.number}</s-table-cell>
										<s-table-cell>{item.horsePower}</s-table-cell>
										<s-table-cell>
											{
												item.gokartStatusName==GokartStatusNames.AtService ? (
													<s-badge tone="critical">
														{t("SeeAllGokarts.gokart-status-at-service")}
													</s-badge>
												):(
													<s-badge tone="success">
														{t("SeeAllGokarts.gokart-status-available")}
													</s-badge>
												)
											}
										</s-table-cell>
										<s-table-cell>{item.mechanicalNote}</s-table-cell>
										<s-table-cell>
											<s-button
												icon="edit"
												accessibilityLabel="edit"
												commandFor={`change-data-modal-${item.idGokart}`}
												command="--show"
												disabled={!item.isEligibleForChangingData}
											/>

											<s-modal
												onHide={() => {
													navigate(location.pathname);
													setNonDirtyFormError("");
												}}
												id={`change-data-modal-${item.idGokart}`}
												heading={t("SeeAllGokarts.change-data")}
												ref={(el) => {
													if (el) modalRefs.current.set(item.idGokart, el);
												}}
											>
												<s-stack gap="base" alignItems="center">
													<Form
														method="post"
														onSubmit={(e) => handleFormSubmit(e, item)}
													>
														<s-stack
															gap="base large" alignItems="center"
															padding="small large-500 small large-500">
															<s-text>
																{t("SeeAllGokarts.change-data-info")}
															</s-text>

															<input type="hidden" name="idGokart" value={item.idGokart}/>

															<s-select
																name="horsePowerToSet"
																label={t("AddAGokart.horsepower-label")}
																details={t("AddAGokart.horsepower-details")}
																value={String(item.horsePower)}
																required
															>
																{
																	Array.from({length: 25}).map((it, index) => {
																			const indexVal = index + 1;
																			return (<s-option
																				key={indexVal}
																				value={String(indexVal)}>{indexVal}
																			</s-option>);
																		}
																	)
																}
															</s-select>

															<s-select
																name="statusToSet"
																label={t("SeeAllGokarts.gokart-current-status-label")}
																details={t("SeeAllGokarts.gokart-status-details")}
																value={item.gokartStatusName}
																required
															>
																<s-option
																	key={item.idGokart + GokartStatusNames.Available}
																	value={GokartStatusNames.Available}>
																	{t("SeeAllGokarts.gokart-status-available")}
																</s-option>

																<s-option
																	key={item.idGokart + GokartStatusNames.AtService}
																	value={GokartStatusNames.AtService}>
																	{t("SeeAllGokarts.gokart-status-at-service")}
																</s-option>
															</s-select>

															<s-text-area
																name="mechanicalNoteToSet"
																label={t("SeeAllGokarts.gokart-current-status-label")}
																value={item.mechanicalNote}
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
