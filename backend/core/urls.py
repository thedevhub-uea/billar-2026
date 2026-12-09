from django.urls import path

from . import views

urlpatterns = [
    path("health", views.health, name="health"),
    path("auth/csrf", views.csrf, name="csrf"),
    path("auth/register", views.register, name="register"),
    path("auth/login", views.login_view, name="login"),
    path("auth/logout", views.logout_view, name="logout"),
    path("auth/me", views.me, name="me"),
    path("profile", views.profile, name="profile"),
    path("profile/delete", views.delete_account, name="delete-account"),
    path("sync", views.sync, name="sync"),
    path("runs", views.start_run, name="start-run"),
    path("runs/<int:run_id>/finish", views.finish_run, name="finish-run"),
]
