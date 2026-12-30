"""Request-body validation (pydantic replaces zod). Field names are the camelCase names the frontend sends.
Unknown keys are ignored, nulls are rejected for optional fields, exactly like the zod schemas."""
import re
from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, create_model, field_validator
from pydantic.fields import FieldInfo

from .models import FACILITY_GROUPS, GENDERS, PHOTO_CATEGORIES, RATING_KEYS, SCHOOL_TYPES

Str = lambda mn=0, mx=None: Annotated[str, StringConstraints(strip_whitespace=True, min_length=mn, max_length=mx)]  # noqa: E731
Lit = lambda xs: Literal[tuple(xs)]  # noqa: E731
Score = Annotated[float, Field(ge=1, le=5)]
StrList = lambda mx: Annotated[list[Str(1)], Field(max_length=mx)]  # noqa: E731


class Base(BaseModel):
    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)


def partial(model: type[BaseModel], name: str) -> type[BaseModel]:
    """Every field optional (PATCH bodies). The 'send at least one field' rule is checked by `parse_partial`."""
    fields = {k: (v.annotation, FieldInfo.merge_field_infos(v, default=None)) for k, v in model.model_fields.items()}
    return create_model(name, __base__=Base, **fields)


def parse(model: type[BaseModel], data) -> dict:
    """Validated dict of the fields that were actually sent."""
    if not isinstance(data, dict):
        data = {}
    return model.model_validate(data).model_dump(exclude_unset=True)


def parse_partial(model: type[BaseModel], data, message="Send at least one field") -> dict:
    out = parse(model, data)
    if not out:
        from .errors import ApiError as AppError
        raise AppError(400, "Validation failed", {"_": [message]})
    return out


def _indian_mobile(v: str) -> str:
    if not re.fullmatch(r"[6-9]\d{9}", v):
        raise ValueError("Enter a valid 10-digit Indian mobile number")
    return v


def _email(v: str) -> str:
    v = v.strip().lower()
    if len(v) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
        raise ValueError("Enter a valid email address")
    return v


IndianMobile = Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(_indian_mobile)]
EmailField = Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(_email)]
CLASS_OPTIONS = ["Playgroup", "Nursery", "LKG", "UKG"] + [f"Class {i}" for i in range(1, 13)]


def _strong(v: str) -> str:
    if not (re.search(r"[A-Za-z]", v) and re.search(r"\d", v)):
        raise ValueError("Use at least one letter and one number")
    return v


Password = Annotated[str, Field(min_length=8, max_length=128)]
StrongPassword = Annotated[str, Field(min_length=8, max_length=128), AfterValidator(_strong)]


class _PwMatch(Base):
    password: str
    confirmPassword: str

    @field_validator("confirmPassword")
    @classmethod
    def _match(cls, v, info):
        if info.data.get("password") != v:
            raise ValueError("Passwords do not match")
        return v


class RegisterBody(_PwMatch):
    firstName: Str(1, 60)
    lastName: Str(1, 60)
    classApplying: Lit(CLASS_OPTIONS)
    email: EmailField
    phone: IndianMobile
    password: Password
    consent: Literal[True]


class LoginBody(Base):
    email: EmailField
    password: Str(1, 128)
    portal: Literal["owner"] | None = None


class OwnerSignupBody(_PwMatch):
    fullName: Str(1, 120) | None = None
    firstName: Str(0, 60) | None = None
    lastName: Str(0, 60) | None = None
    designation: Str(1, 120) | None = None
    designationOther: Str(0, 120) | None = None
    institutionName: Str(0, 200) | None = None
    affiliationRef: Str(0, 100) | None = None
    isClaim: bool | None = False
    claimedSchoolId: int | None = None
    ownerEmail: EmailField
    ownerPhone: IndianMobile
    state: Str(2, 60)
    district: Str(0, 120) | None = None
    city: Str(2, 80)
    locality: Str(0, 150) | None = None
    pincode: Str(0, 16) | None = None
    password: StrongPassword
    schoolName: Str(2, 200)
    schoolType: str = 'Day School'
    schoolTypeOther: Str(0, 100) | None = None
    address: Str(0, 400) | None = None
    verificationDocuments: list[dict | str] | None = None
    verificationNotes: Str(0, 2000) | None = None
    captchaId: Str(10, 64)
    captchaText: Str(3, 12)
    emailProof: Str(20, 2000)
    consent: Literal[True]


class EmailOnly(Base):
    email: EmailField


class EmailCode(Base):
    email: EmailField
    code: Annotated[str, Field(pattern=r"^\d{6}$")]


class AdminUserPatch(Base):
    firstName: Str(1, 60) | None = None
    lastName: Str(1, 60) | None = None
    phone: IndianMobile | None = None
    status: Literal["active", "suspended"] | None = None


class ReasonBody(Base):
    reason: Str(3, 500)


class OptionalReasonBody(Base):
    reason: Str(0, 500) | None = None


class SchoolStatusBody(Base):
    status: Literal["approved", "suspended", "archived"]


class ListingReviewBody(Base):
    decision: Literal["approved", "rejected", "info_requested"]
    note: Str(0, 500) | None = None


class PhotoReviewBody(Base):
    decision: Literal["approved", "rejected"]
    note: Str(0, 300) | None = None


class PlacementBody(Base):
    featured: bool | None = None
    recommended: bool | None = None


# ------------------------------------------------------------------ schools
class Video(Base):
    title: Str(1)
    youtubeId: Str(11, 11) | None = None


class Alumnus(Base):
    name: Str(1)
    batch: str | None = None
    rank: str | None = None
    wentTo: Str(1)
    photo: str | None = None


class ResultRow(Base):
    year: int
    board: str
    level: str
    passPercent: float = Field(ge=0, le=100)
    distinction: float | None = Field(default=None, ge=0, le=100)
    topScore: str | None = None


class CreateSchool(Base):
    name: Str(2, 200)
    city: Str(1, 100)
    state: Str(1, 100)
    type: Lit(SCHOOL_TYPES)
    classes: Str(1, 40)
    area: Str(0, 150) | None = None
    boards: Annotated[list[Str(1)], Field(max_length=10)] | None = None
    gender: Lit(GENDERS) | None = None
    session: Str(0, 20) | None = None
    description: Str(0, 3000) | None = None
    hostel: bool | None = None
    rating: float | None = Field(default=None, ge=0, le=5)
    reviews: int | None = Field(default=None, ge=0)
    feeMin: float | None = Field(default=None, ge=0)
    feeMax: float | None = Field(default=None, ge=0)
    admissionsOpen: bool | None = None
    international: bool | None = None
    partner: bool | None = None
    categories: StrList(20) | None = None
    facilities: StrList(30) | None = None
    image: Str(0, 500) | None = None
    sourceUrl: Str(0, 2000) | None = None
    slug: Str(2, 250) | None = None
    views: int | None = Field(default=None, ge=0)
    parentRating: float | None = Field(default=None, ge=0, le=5)
    address: Str(0, 400) | None = None
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    founded: int | None = Field(default=None, ge=1500, le=2100)
    highlights: StrList(20) | None = None
    gallery: StrList(40) | None = None
    videos: Annotated[list[Video], Field(max_length=10)] | None = None
    alumni: Annotated[list[Alumnus], Field(max_length=20)] | None = None
    studentTeacherRatio: Str(0, 20) | None = None
    campusSize: Str(0, 40) | None = None
    boardingType: Str(0, 40) | None = None
    medium: Str(0, 60) | None = None
    academicSession: Str(0, 40) | None = None
    schoolTiming: Str(0, 100) | None = None
    affiliationNo: Str(0, 100) | None = None
    languages: StrList(15) | None = None
    applicationFee: float | None = Field(default=None, ge=0)
    # applicationFee: float | None = Field(default=None, ge=0)
    feesNote: Str(0, 1000) | None = None
    email: Str(0, 120) | None = None
    website: Str(0, 250) | None = None
    phone: Str(0, 40) | None = None
    awards: StrList(20) | None = None
    ratingParameters: dict[str, Annotated[float, Field(ge=0, le=5)]] | None = None
    results: Annotated[list[ResultRow], Field(max_length=20)] | None = None
    about: Str(0, 10000) | None = None
    locality: Str(0, 200) | None = None
    pincode: Str(0, 20) | None = None
    studentCount: int | None = Field(default=None, ge=0)
    teacherCount: int | None = Field(default=None, ge=0)
    social: dict[str, str] | None = None
    faqs: list[dict[str, str]] | None = None
    documentsRequired: StrList(50) | None = None
    documentsOptional: StrList(50) | None = None
    admissionSteps: StrList(30) | None = None
    classLevels: StrList(40) | None = None


UpdateSchool = partial(CreateSchool, "UpdateSchool")

_ADMIN_EXTRAS = dict(
    status=(Lit(["draft", "pending", "info_requested", "approved", "rejected", "suspended", "archived"]) | None, None),
    verified=(bool | None, None), partner=(bool | None, None), pinRecommended=(bool | None, None), ownerId=(str | None, None),
    branchName=(Str(0, 100) | None, None), isMainCampus=(bool | None, None), logo=(Str(0, 500) | None, None), reviewNote=(Str(0, 500) | None, None),
    udiseCode=(Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\d{11}$")] | None, None),
    verificationLevel=(Lit(["none", "contact", "official"]) | None, None),
    showResults=(bool | None, None),
)
AdminCreateSchool = create_model("AdminCreateSchool", __base__=CreateSchool, **_ADMIN_EXTRAS)
AdminPatchSchool = create_model("AdminPatchSchool", __base__=UpdateSchool, **_ADMIN_EXTRAS)

_OWNER_PICK_PATCH = [
    "description", "about", "area", "locality", "pincode", "address", "boards", "classes", "gender",
    "medium", "hostel", "feeMin", "feeMax", "applicationFee", "feesNote", "facilities", "highlights",
    "languages", "email", "website", "phone", "admissionsOpen", "founded", "studentTeacherRatio",
    "campusSize", "boardingType", "academicSession", "schoolTiming", "affiliationNo", "awards",
    "studentCount", "teacherCount", "documentsRequired", "documentsOptional", "admissionSteps", "faqs",
]
OwnerPatchSchool = create_model("OwnerPatchSchool", __base__=Base, **{k: (CreateSchool.model_fields[k].annotation, FieldInfo.merge_field_infos(CreateSchool.model_fields[k], default=None)) for k in _OWNER_PICK_PATCH})

_OWNER_PICK_CREATE = [
    "name", "city", "state", "type", "classes", "area", "locality", "pincode", "address", "boards",
    "gender", "medium", "hostel", "feeMin", "feeMax", "applicationFee", "feesNote", "facilities",
    "highlights", "languages", "email", "website", "phone", "description", "about", "admissionsOpen",
    "founded", "studentTeacherRatio", "campusSize", "boardingType", "academicSession", "schoolTiming",
    "affiliationNo", "awards", "gallery", "studentCount", "teacherCount", "documentsRequired",
    "documentsOptional", "admissionSteps", "faqs",
]
_UDISE = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\d{11}$")]
OwnerCreateSchool = create_model("OwnerCreateSchool", __base__=Base,
                                 **{k: (CreateSchool.model_fields[k].annotation, CreateSchool.model_fields[k]) for k in _OWNER_PICK_CREATE},
                                 branchName=(Str(0, 100) | None, None), isMainCampus=(bool | None, None), udiseCode=(_UDISE | None, None))
OwnerUpdateSchool = partial(OwnerCreateSchool, "OwnerUpdateSchool")


class BranchBody(Base):
    branchName: Str(2, 100)
    city: Str(1, 100)
    state: Str(1, 100)
    area: Str(0, 150) | None = None
    address: Str(0, 400) | None = None


class InstitutionBody(Base):
    name: Str(2, 200)
    trustName: Str(0, 200) | None = None
    website: Str(0, 200) | None = None
    description: Str(0, 2000) | None = None
    foundedYear: int | None = Field(default=None, ge=1500, le=2100)


class CodeBody(Base):
    code: Str(6, 6)


class PhotoUpload(Base):
    role: Literal["logo", "cover", "gallery"]
    fileName: Str(1, 120)
    data: Str(20)
    caption: Str(0, 200) | None = None
    category: Lit(PHOTO_CATEGORIES) | None = None
    watermark: dict | bool | None = None


class SchoolListQuery(Base):
    q: str | None = None
    city: str | None = None
    state: str | None = None
    type: Lit(SCHOOL_TYPES) | None = None
    board: str | None = None
    gender: Lit(GENDERS) | None = None
    minFee: float | None = Field(default=None, ge=0)
    maxFee: float | None = Field(default=None, ge=0)
    admissionsOpen: bool | None = None
    hostel: bool | None = None
    sort: Lit(["rating", "-rating", "fee", "-fee", "name", "-name", "newest"]) = "-rating"
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=100)

    @field_validator("admissionsOpen", "hostel", mode="before")
    @classmethod
    def _bool(cls, v):
        return {"true": True, "false": False}.get(v, v) if isinstance(v, str) else v


# ------------------------------------------------------------------ reviews / facilities / photos
_RatingsModel = create_model("Ratings", __base__=Base, **{k: (Score | None, None) for k in RATING_KEYS})


class CreateReview(Base):
    schoolId: int | None = Field(default=None, ge=1)
    author: Str(1, 120)
    role: Str(0, 40) | None = None
    rating: Score
    title: Str(0, 200) | None = None
    text: Str(0, 3000) | None = None
    ratings: _RatingsModel | None = None
    verified: bool | None = None
    helpful: int | None = Field(default=None, ge=0)
    reviewedOn: str | None = None
    source: Str(0, 80) | None = None
    status: Lit(["published", "pending", "hidden"]) | None = None


UpdateReview = partial(CreateReview, "UpdateReview")


class CreateFacility(Base):
    schoolId: int | None = Field(default=None, ge=1)
    group: Lit(FACILITY_GROUPS) | None = None
    name: Str(1, 120)
    description: Str(0, 1500) | None = None
    available: bool | None = None
    icon: Str(0, 500) | None = None
    sortOrder: int | None = None


UpdateFacility = partial(CreateFacility, "UpdateFacility")


class CreatePhoto(Base):
    schoolId: int | None = Field(default=None, ge=1)
    url: Str(1, 1000)
    caption: Str(0, 200) | None = None
    category: Lit(PHOTO_CATEGORIES) | None = None
    isCover: bool | None = None
    sortOrder: int | None = None


UpdatePhoto = partial(CreatePhoto, "UpdatePhoto")


class RelatedListQuery(Base):
    schoolId: int | None = Field(default=None, ge=1)
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=50, ge=1, le=200)
    status: Lit(["published", "pending", "hidden"]) | None = None
    minRating: float | None = Field(default=None, ge=1, le=5)
    sort: Lit(["newest", "oldest", "helpful", "rating", "-rating"]) = "newest"
    group: Lit(FACILITY_GROUPS) | None = None
    category: Lit(PHOTO_CATEGORIES) | None = None


# ------------------------------------------------------------------ add-school wizard / enquiries
class WebsiteCheckBody(Base):
    url: Str(4, 300)


class FacilityPick(Base):
    group: Lit(FACILITY_GROUPS) = "Other"
    name: Str(1, 120)
    description: Str(0, 1500) | None = None


class FacilitiesBody(Base):
    items: Annotated[list[FacilityPick], Field(max_length=120)]


class EnquiryBody(Base):
    parentName: Str(2, 120)
    email: EmailField | None = None
    phone: IndianMobile
    classApplying: Str(1, 40) | None = None
    message: Str(0, 1500) | None = None


class EnquiryPatch(Base):
    status: Literal["new", "contacted", "closed"]


class ListItemsBody(Base):
    """Highlights / awards / languages / videos / alumni / results, saved one section at a time from the wizard."""
    highlights: StrList(20) | None = None
    awards: StrList(20) | None = None
    languages: StrList(15) | None = None
    videos: Annotated[list[Video], Field(max_length=10)] | None = None
    alumni: Annotated[list[Alumnus], Field(max_length=20)] | None = None
    results: Annotated[list[ResultRow], Field(max_length=20)] | None = None


class AdmissionBody(Base):
    schoolId: int
    studentName: Str(2, 100)
    dob: date
    gender: Lit(["Male", "Female", "Other"])
    classApplying: Str(1, 40)
    session: Str(0, 20) = ""
    previousSchool: Str(0, 160) = ""
    guardianName: Str(2, 100)
    relation: Lit(["Father", "Mother", "Guardian"])
    phone: IndianMobile
    address: Str(5, 300)
    message: Str(0, 1000) = ""
    consent: bool

    @field_validator("dob")
    @classmethod
    def _age(cls, v: date) -> date:
        years = (date.today() - v).days / 365.25
        if not 1.5 <= years <= 21:
            raise ValueError("Enter the student's real date of birth")
        return v

    @field_validator("consent")
    @classmethod
    def _consent(cls, v: bool) -> bool:
        if v is not True:
            raise ValueError("Please confirm the details are correct")
        return v


class AdmissionDecision(Base):
    status: Lit(["under_review", "accepted", "rejected", "withdrawn"])
    note: Str(0, 500) = ""
