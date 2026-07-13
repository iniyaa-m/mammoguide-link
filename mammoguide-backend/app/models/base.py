from pydantic import BaseModel, Field
from bson import ObjectId
from typing import Any


class PyObjectId(str):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return str(v)

    @classmethod
    def __get_pydantic_core_schema__(cls, source_type: Any, handler: Any):
        from pydantic_core import core_schema
        return core_schema.no_info_plain_validator_function(
            lambda v: cls.validate(str(v)) if ObjectId.is_valid(str(v)) else (_ for _ in ()).throw(ValueError("Invalid ObjectId"))
        )


class MongoBaseModel(BaseModel):
    model_config = {"populate_by_name": True, "arbitrary_types_allowed": True}
