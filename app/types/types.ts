export type ActionData = | { success: true; message: string } | { success: false; error: string };

export type GokartDto = {
	idGokart: string,
	number: number,
	horsePower: number,
	gokartStatusName: string,
	mechanicalNote: string,
	isEligibleForChangingData: string
}

export enum GokartStatusNames {
	Available = "Available",
	AtService = "At service",
}

export enum RideStatusName {
	InProgress = "In progress",
	WaitingForFinish = "Waiting for finish",
	Finished = "Finished",
}

export type GokartsPaged = {
	items: GokartDto[],
	page: number,
	pageSize: number,
	totalCount: number,
	hasNextPage: boolean,
	hasPreviousPage: boolean,
}

export type NonRidingGokartsNonPaged = {
	nonRidingGokarts: GokartDto[],
}

export type RideDto = {
	idRide: string,
	idGokart: string,
	number: number,
	horsePowerPerRide: number,
	rideTime: number,
	rideStartTime: string,
	calculatedRideStatus: string,
	employeeNote: string,
}

export type RidesPaged = {
	items: RideDto[],
	page: number,
	pageSize: number,
	totalCount: number,
	hasNextPage: boolean,
	hasPreviousPage: boolean,
}
