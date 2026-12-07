from types import SimpleNamespace

from app.routers.education import has_vip_education_access


def make_user(plan="free"):
    return SimpleNamespace(plan=plan)


def test_vip_plan_can_access_education():
    assert has_vip_education_access(make_user("vip"))


def test_free_and_member_plans_cannot_access_education():
    assert not has_vip_education_access(make_user("free"))
    assert not has_vip_education_access(make_user("member"))


def test_missing_or_unknown_plan_fails_closed():
    assert not has_vip_education_access(None)
    assert not has_vip_education_access(SimpleNamespace(plan=None))
    assert not has_vip_education_access(make_user("VIP"))
    assert not has_vip_education_access(make_user("education_member"))


def test_existing_education_subscription_does_not_override_non_vip_plan():
    # The access decision is based on the persisted account plan, not a legacy
    # standalone Education subscription or client-side account data.
    non_vip_user = make_user("member")
    assert not has_vip_education_access(non_vip_user)
